import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  API_KEY_PREFIX,
  TRIAL_EMAIL_LIMIT,
  hashApiKey,
  isRateLimited,
  isSenderAllowed,
  isWithinTrialLimit,
  parseAddress,
  recipientCount,
  suppressedRecipients,
  senderDomain,
  signWebhook,
  verificationRecord,
  type SendEmailInput,
} from "./email-api";
import { deliverEmail } from "./delivery.server";
import type { SesEvent } from "./ses.server";

export type ApiCaller = { userId: string; keyId: string | null };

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
  | { ok: true; id: string; status: "queued" | "sent" | "failed"; deduplicated?: boolean }
  | { ok: false; status: number; message: string; name?: string };

/* In-process guards. Single-instance only: a schema-backed store (unique
 * idempotency column, DB rate counter) is the durable upgrade via Lovable. */
const rateWindow = new Map<string, number[]>();
const idempotent = new Map<
  string,
  { id: string; status: "queued" | "sent" | "failed"; at: number }
>();
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

export async function acceptEmail(
  caller: ApiCaller,
  input: SendEmailInput,
  options: { idempotencyKey?: string | undefined } = {},
): Promise<AcceptResult> {
  const now = Date.now();
  const idemKey = options.idempotencyKey ? `${caller.userId}:${options.idempotencyKey}` : null;
  if (idemKey) {
    const prior = idempotent.get(idemKey);
    if (prior && now - prior.at < IDEMPOTENCY_TTL_MS)
      return { ok: true, id: prior.id, status: prior.status, deduplicated: true };
  }
  const stamps = (rateWindow.get(caller.userId) ?? []).filter((t) => now - t < 60_000);
  if (isRateLimited(stamps, now))
    return {
      ok: false,
      status: 429,
      name: "rate_limited",
      message: "Rate limit: at most 30 sends per minute per account.",
    };
  stamps.push(now);
  rateWindow.set(caller.userId, stamps);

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

  // Suppression pre-check: never send to a bounced/complained/manual address.
  const recipients = [...input.to, ...(input.cc ?? []), ...(input.bcc ?? [])]
    .map((a) => parseAddress(a))
    .filter((a): a is string => a !== null);
  const db = supabaseAdmin as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (
          c: string,
          v: string,
        ) => {
          in: (
            c: string,
            v: string[],
          ) => Promise<{ data: { address: string }[] | null; error: { message: string } | null }>;
        };
      };
    };
  };
  const { data: suppressedRows, error: suppressionError } = await db
    .from("suppressions")
    .select("address")
    .eq("user_id", caller.userId)
    .in("address", recipients);
  if (suppressionError) return { ok: false, status: 500, message: "Could not check suppressions" };
  const blocked = suppressedRecipients(
    input,
    (suppressedRows ?? []).map((r) => r.address),
  );
  if (blocked.length)
    return {
      ok: false,
      status: 422,
      name: "suppressed_recipient",
      message: `Suppressed recipient: ${blocked.join(", ")}. Remove the suppression to send.`,
    };

  // Trial cap: 200 recipients total per customer (cc/bcc of past sends were
  // not stored, so history counts stored to_addresses; new sends count all).
  // Active paid plan (coupon/manual/checkout) is exempt; monthly quota
  // enforcement is the follow-up once plan state is live.
  const { hasPaidExemption } = await import("./plan.server");
  if (!(await hasPaidExemption(caller.userId))) {
    const { data: priorEmails, error: countError } = await supabaseAdmin
      .from("emails")
      .select("to_addresses")
      .eq("user_id", caller.userId);
    if (countError) return { ok: false, status: 500, message: "Could not check trial usage" };
    const usedRecipients = (priorEmails ?? []).reduce((sum, e) => sum + e.to_addresses.length, 0);
    if (!isWithinTrialLimit(usedRecipients, recipientCount(input))) {
      return {
        ok: false,
        status: 429,
        name: "trial_limit_reached",
        message: `Free trial limit reached: ${TRIAL_EMAIL_LIMIT} recipients total per customer. Upgrade to keep sending.`,
      };
    }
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
  const finish = (status: "queued" | "sent" | "failed"): AcceptResult => {
    if (idemKey) idempotent.set(idemKey, { id: data.id, status, at: Date.now() });
    return { ok: true, id: data.id, status };
  };
  const delivery = await deliverEmail(input);
  if (!delivery.configured) return finish("queued");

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
    return finish("sent");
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
  return finish("failed");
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
