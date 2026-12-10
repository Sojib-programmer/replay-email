import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  API_KEY_PREFIX,
  TRIAL_EMAIL_LIMIT,
  hashApiKey,
  isSenderAllowed,
  isWithinTrialLimit,
  senderDomain,
  signWebhook,
  verificationRecord,
  type SendEmailInput,
} from "./email-api";
import { deliverEmail } from "./delivery.server";
import type { SesEvent } from "./ses.server";

export type ApiCaller = { userId: string; keyId: string };

export async function authenticateApiKey(request: Request): Promise<ApiCaller | null> {
  const header = request.headers.get("authorization") ?? "";
  const key = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!key.startsWith(API_KEY_PREFIX)) return null;

  const { data } = await supabaseAdmin
    .from("api_keys")
    .select("id, user_id")
    .eq("key_hash", await hashApiKey(key))
    .maybeSingle();
  if (!data) return null;

  await supabaseAdmin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);
  return { userId: data.user_id, keyId: data.id };
}

type AcceptResult =
  | { ok: true; id: string; status: "queued" | "sent" | "failed" }
  | { ok: false; status: number; message: string };

export async function acceptEmail(caller: ApiCaller, input: SendEmailInput): Promise<AcceptResult> {
  const { data: domains, error: domainError } = await supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", caller.userId)
    .eq("status", "verified");
  if (domainError) return { ok: false, status: 500, message: "Could not check sending domains" };

  if (
    !isSenderAllowed(
      input.from,
      (domains ?? []).map((d) => d.name),
    )
  ) {
    return {
      ok: false,
      status: 403,
      message: `The domain ${senderDomain(input.from) ?? ""} is not verified. Add and verify it under Domains.`,
    };
  }

  // Trial cap: 200 emails total per customer account, counted before accept.
  const { count, error: countError } = await supabaseAdmin
    .from("emails")
    .select("id", { count: "exact", head: true })
    .eq("user_id", caller.userId);
  if (countError) return { ok: false, status: 500, message: "Could not check trial usage" };
  if (!isWithinTrialLimit(count ?? 0)) {
    return {
      ok: false,
      status: 429,
      message: `Free trial limit reached: ${TRIAL_EMAIL_LIMIT} emails total per customer. Upgrade to keep sending.`,
    };
  }

  const { data, error } = await supabaseAdmin
    .from("emails")
    .insert({
      user_id: caller.userId,
      api_key_id: caller.keyId,
      from_address: input.from,
      to_addresses: input.to,
      subject: input.subject,
      html: input.html ?? null,
      text_body: input.text ?? null,
      status: "queued",
    })
    .select("id, created_at")
    .single();
  if (error || !data) return { ok: false, status: 500, message: "Could not store the email" };

  await dispatchWebhooks(caller.userId, "email.queued", {
    email_id: data.id,
    from: input.from,
    to: input.to,
    subject: input.subject,
    created_at: data.created_at,
  });

  // Delivery step: SES when configured, else Postal, else stays honestly queued.
  const delivery = await deliverEmail(input);
  if (!delivery.configured) return { ok: true, id: data.id, status: "queued" };

  if (delivery.ok) {
    await supabaseAdmin
      .from("emails")
      .update({ status: "sent", provider_id: delivery.providerId, error: null })
      .eq("id", data.id);
    await dispatchWebhooks(caller.userId, "email.sent", {
      email_id: data.id,
      provider: delivery.provider,
      provider_id: delivery.providerId,
      from: input.from,
      to: input.to,
      subject: input.subject,
      created_at: data.created_at,
    });
    return { ok: true, id: data.id, status: "sent" };
  }

  await supabaseAdmin
    .from("emails")
    .update({ status: "failed", error: delivery.error })
    .eq("id", data.id);
  await dispatchWebhooks(caller.userId, "email.failed", {
    email_id: data.id,
    provider: delivery.provider,
    error: delivery.error,
    from: input.from,
    to: input.to,
    subject: input.subject,
    created_at: data.created_at,
  });
  return { ok: true, id: data.id, status: "failed" };
}

export type EmailSummary = {
  id: string;
  from: string;
  to: string[];
  subject: string;
  status: string;
  created_at: string;
};

const toSummary = (row: {
  id: string;
  from_address: string;
  to_addresses: string[];
  subject: string;
  status: string;
  created_at: string;
}): EmailSummary => ({
  id: row.id,
  from: row.from_address,
  to: row.to_addresses,
  subject: row.subject,
  status: row.status,
  created_at: row.created_at,
});

/** Recent emails for the API-key account only, newest first. */
export async function listEmails(caller: ApiCaller, limit = 20): Promise<EmailSummary[]> {
  const { data } = await supabaseAdmin
    .from("emails")
    .select("id, from_address, to_addresses, subject, status, created_at")
    .eq("user_id", caller.userId)
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 100));
  return (data ?? []).map(toSummary);
}

/** One email, only for the API-key account that sent it. */
export async function getEmail(caller: ApiCaller, id: string): Promise<EmailSummary | null> {
  const { data } = await supabaseAdmin
    .from("emails")
    .select("id, from_address, to_addresses, subject, status, created_at")
    .eq("id", id)
    .eq("user_id", caller.userId)
    .maybeSingle();
  return data ? toSummary(data) : null;
}

/**
 * Applies a verified SES bounce/complaint/delivery event: updates the email
 * row matched by provider_id, records suppressions (permanent bounce /
 * complaint) and fires the account's webhooks. The suppressions table ships
 * via docs/aws-ses-suppressions-migration.sql (not yet applied); until then
 * the insert fails soft and the status update still lands.
 */
export async function applySesEvent(
  event: SesEvent,
): Promise<{ matched: boolean; suppressed: number }> {
  if (!event.providerId) return { matched: false, suppressed: 0 };

  const { data: email } = await supabaseAdmin
    .from("emails")
    .select("id, user_id, status, from_address, to_addresses, subject, created_at")
    .eq("provider_id", event.providerId)
    .maybeSingle();
  if (!email) return { matched: false, suppressed: 0 };

  let suppressed = 0;
  if (event.suppress.length) {
    const rows = event.suppress.map((address) => ({
      user_id: email.user_id,
      address,
      reason: event.kind === "complaint" ? "complaint" : "permanent_bounce",
      detail: event.detail,
      email_id: email.id,
    }));
    // suppressions is not in the generated Database types until the migration runs.
    const db = supabaseAdmin as unknown as {
      from: (table: string) => {
        upsert: (
          values: Record<string, unknown>[],
          options: { onConflict: string },
        ) => Promise<{ error: { code?: string; message: string } | null }>;
      };
    };
    const { error } = await db.from("suppressions").upsert(rows, { onConflict: "user_id,address" });
    if (error) {
      console.error(`Suppression insert failed (migration applied?): ${error.message}`);
    } else {
      suppressed = rows.length;
    }
  }

  if (email.status !== event.status) {
    await supabaseAdmin
      .from("emails")
      .update({
        status: event.status,
        error: event.status === "delivered" ? null : event.detail,
      })
      .eq("id", email.id);
    await dispatchWebhooks(email.user_id, `email.${event.status}`, {
      email_id: email.id,
      provider: "ses",
      provider_id: event.providerId,
      recipients: event.recipients,
      detail: event.detail,
      from: email.from_address,
      to: email.to_addresses,
      subject: email.subject,
      created_at: email.created_at,
    });
  }

  return { matched: true, suppressed };
}

async function dispatchWebhooks(userId: string, type: string, data: Record<string, unknown>) {
  const { data: hooks } = await supabaseAdmin
    .from("webhooks")
    .select("id, url, secret")
    .eq("user_id", userId)
    .contains("events", [type]);
  if (!hooks?.length) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({ type, created_at: new Date().toISOString(), data });

  await Promise.allSettled(
    hooks.map(async (hook) => {
      let status = 0; // 0 = endpoint unreachable
      try {
        const response = await fetch(hook.url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "replay-timestamp": String(timestamp),
            "replay-signature": await signWebhook(hook.secret, timestamp, body),
          },
          body,
          redirect: "manual",
          signal: AbortSignal.timeout(5000),
        });
        status = response.status;
      } catch (error) {
        console.error(`Webhook ${hook.id} delivery failed`, error);
      }
      await supabaseAdmin
        .from("webhooks")
        .update({ last_delivery_status: status, last_delivery_at: new Date().toISOString() })
        .eq("id", hook.id);
    }),
  );
}

/** Looks up the TXT record over DNS-over-HTTPS and checks it carries the account's token. */
export async function domainHasVerificationRecord(domain: string, token: string): Promise<boolean> {
  const record = verificationRecord(domain, token);
  const response = await fetch(
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(record.host)}&type=TXT`,
    {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) throw new Error(`DNS lookup failed [${response.status}]`);
  const payload = (await response.json()) as { Answer?: { data?: string }[] };
  return (payload.Answer ?? []).some(
    (answer) => (answer.data ?? "").replaceAll('"', "").trim() === record.value,
  );
}
