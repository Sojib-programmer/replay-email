import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  API_KEY_PREFIX,
  TRIAL_EMAIL_LIMIT,
  TRIAL_OUTSIDE_RECIPIENTS_PER_DAY,
  confirmedAccountEmail,
  hashApiKey,
  isSenderAllowed,
  parseAddress,
  recipientCount,
  suppressedRecipients,
  senderDomain,
  verificationRecord,
  type SendEmailInput,
} from "./email-api";
import { deliverEmail } from "./delivery.server";
import { withPoweredByFooter } from "./powered-by";
import { PAUSE_MESSAGE, type PauseReason } from "./sending-health";
import { sendingPauseFor } from "./sending-health.server";
import { dispatchWebhooks } from "./webhook.server";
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
  | {
      ok: true;
      id: string;
      status: "queued" | "sent" | "failed";
      deduplicated?: boolean;
      /** Provider error when status=failed; internal mapping only, never raw to public API. */
      error?: string;
    }
  | { ok: false; status: number; message: string; name?: string };

/* Durable guards (21 Dec 2026 hardening): idempotency (24h, unique
 * (user_id, idempotency_key)), rate limit and quota are enforced
 * atomically in Postgres by replay_claim_send under a per-account
 * advisory lock — see docs/hardening-migration-2026-12-21.sql. */

export async function acceptEmail(
  caller: ApiCaller,
  rawInput: SendEmailInput,
  options: { idempotencyKey?: string | undefined } = {},
): Promise<AcceptResult> {
  // Powered-by everywhere (Sojib 26 Dec 2026, supersedes no-footer):
  // every send — API, MCP, Compose, Mailbox, test — carries the footer.
  // Applied before storage so the audit row and retries match what was
  // delivered; idempotent for already-branded templates.
  const input = withPoweredByFooter(rawInput);
  // Account-deletion grace: sending stops from the request, not from
  // execution. Fail-open until the retention migration lands.
  const { isAccountDeletionOpen } = await import("./retention.server");
  if (await isAccountDeletionOpen(caller.userId))
    return {
      ok: false,
      status: 403,
      name: "account_deletion_pending",
      message:
        "This account is scheduled for deletion and sending is disabled. Cancel the deletion in Settings to resume.",
    };

  // Reputation guard: customers choose their recipients, so an account whose
  // mail bounces or is reported as spam too often stops here, on every path.
  let pause: PauseReason | null;
  try {
    pause = await sendingPauseFor(caller.userId);
  } catch (error) {
    console.error("[emails] sending health check failed", error);
    return { ok: false, status: 500, message: "Could not check sending health" };
  }
  if (pause)
    return { ok: false, status: 403, name: "sending_paused", message: PAUSE_MESSAGE[pause] };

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

  // SES unlock gate (automation on only): a provisioned identity whose
  // DKIM/MAIL FROM are not SUCCESS yet cannot send unauthenticated.
  // Automation off, legacy/manual domain, or SES unreachable => allowed,
  // so existing verified domains keep current behaviour.
  const { sesSendingGate } = await import("./ses-identity.server");
  const gate = await sesSendingGate(senderDomain(input.from) ?? "");
  if (!gate.allowed) {
    return {
      ok: false,
      status: 403,
      name: "ses_identity_not_ready",
      message: `Sending setup for ${senderDomain(input.from) ?? ""} is not complete yet (${gate.missing ?? "dkim"} pending). Finish the DNS records under Domains, then check again.`,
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

  // Quota + rate + idempotency + insert, atomically in Postgres.
  // Trial = 200 recipients total (all-time window); paid = monthly quota
  // per UTC calendar month, hard cap (no overage billing — copy must say
  // hard cap, not overage). recipient_count persists to+cc+bcc.
  const { getAccountPlan } = await import("./plan.server");
  const { isPaidActive, monthlyQuota, quotaWindow, rateLimitForPlan } = await import("./plan");
  const plan = await getAccountPlan(caller.userId);
  const paid = isPaidActive(plan);
  const quota = paid ? monthlyQuota(plan) : TRIAL_EMAIL_LIMIT;
  const window = paid
    ? quotaWindow()
    : { start: "1970-01-01T00:00:00.000Z", end: "2999-01-01T00:00:00.000Z" };
  const rateMax = rateLimitForPlan(plan);
  const rpc = supabaseAdmin as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{
      data: { verdict: string; id?: string; status?: string; created_at?: string } | null;
      error: { message: string } | null;
    }>;
  };
  let outsideCap: Record<string, unknown> = {};
  if (!paid) {
    const { data: account, error: accountError } = await supabaseAdmin.auth.admin.getUserById(
      caller.userId,
    );
    if (accountError) return { ok: false, status: 500, message: "Could not check the account" };
    outsideCap = {
      p_outside_cap: TRIAL_OUTSIDE_RECIPIENTS_PER_DAY,
      p_own_email: confirmedAccountEmail(account.user),
      p_own_domains: (domains ?? []).map((d) => d.name),
    };
  }
  const claimFn = paid ? "replay_claim_send" : "replay_claim_send_capped";
  const { data: claim, error: claimError } = await rpc.rpc(claimFn, {
    p_user: caller.userId,
    p_api_key: caller.keyId,
    p_idempotency_key: options.idempotencyKey ?? null,
    p_from: input.from,
    p_to: input.to,
    p_cc: input.cc ?? [],
    p_bcc: input.bcc ?? [],
    p_subject: input.subject,
    p_html: input.html ?? null,
    p_text: input.text ?? null,
    p_recipient_count: recipientCount(input),
    p_quota: quota,
    p_quota_start: window.start,
    p_quota_end: window.end,
    p_rate_max: rateMax,
    ...outsideCap,
  });
  if (claimError || !claim) return { ok: false, status: 500, message: "Could not store the email" };
  if (claim.verdict === "duplicate" && claim.id)
    return {
      ok: true,
      id: claim.id,
      status: (claim.status as "queued" | "sent" | "failed") ?? "queued",
      deduplicated: true,
    };
  if (claim.verdict === "rate_limited")
    return {
      ok: false,
      status: 429,
      name: "rate_limited",
      message: `Rate limit: at most ${rateMax} sends per minute on your plan. Wait and retry with backoff.`,
    };
  if (claim.verdict === "recipient_cap")
    return {
      ok: false,
      status: 429,
      name: "trial_recipient_limit",
      message: `Free trial: at most ${TRIAL_OUTSIDE_RECIPIENTS_PER_DAY} different recipients outside your own domains per 24 hours. Upgrade or try again later.`,
    };
  if (claim.verdict === "quota_reached")
    return paid
      ? {
          ok: false,
          status: 429,
          name: "monthly_quota_reached",
          message: `Monthly quota reached: ${quota} recipients per month on your plan (hard cap, no overage). Upgrade or wait for next month.`,
        }
      : {
          ok: false,
          status: 429,
          name: "trial_limit_reached",
          message: `Free trial limit reached: ${TRIAL_EMAIL_LIMIT} recipients total per customer. Upgrade to keep sending.`,
        };
  if (claim.verdict !== "ok" || !claim.id)
    return { ok: false, status: 500, message: "Could not store the email" };
  const data = { id: claim.id, created_at: claim.created_at ?? new Date().toISOString() };

  await dispatchWebhooks(caller.userId, "email.queued", {
    email_id: data.id,
    from: input.from,
    to: input.to,
    subject: input.subject,
    created_at: data.created_at,
  });

  // Delivery step: SES when configured, else Postal, else stays honestly queued.
  const finish = (status: "queued" | "sent" | "failed", error?: string): AcceptResult => ({
    ok: true,
    id: data.id,
    status,
    ...(error ? { error } : {}),
  });
  const delivery = await deliverEmail(input);
  if (!delivery.configured) {
    await updateEmailRow(data.id, {
      delivery_attempts: 1,
      next_attempt_at: new Date(Date.now() + 15 * 60_000).toISOString(),
    });
    return finish("queued");
  }

  if (delivery.ok) {
    await updateEmailRow(data.id, {
      status: "sent",
      provider_id: delivery.providerId,
      error: null,
      delivery_attempts: 1,
      next_attempt_at: null,
    });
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

  await updateEmailRow(data.id, {
    status: "failed",
    error: delivery.error,
    delivery_attempts: 1,
    next_attempt_at: new Date(Date.now() + 5 * 60_000).toISOString(),
  });
  await dispatchWebhooks(caller.userId, "email.failed", {
    email_id: data.id,
    provider: delivery.provider,
    error: delivery.error,
    from: input.from,
    to: input.to,
    subject: input.subject,
    created_at: data.created_at,
  });
  return finish("failed", delivery.error);
}

/** Updates columns added by the hardening migration (not in generated types). */
async function updateEmailRow(id: string, values: Record<string, unknown>): Promise<void> {
  const db = supabaseAdmin as unknown as {
    from: (t: string) => {
      update: (v: Record<string, unknown>) => {
        eq: (c: string, v: string) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
  const { error } = await db.from("emails").update(values).eq("id", id);
  if (error) console.error(`[emails] update failed: ${error.message}`);
}

export const MAX_DELIVERY_ATTEMPTS = 3;
const DELIVERY_RETRY_DELAYS_MS = [5 * 60_000, 30 * 60_000];

/**
 * Durable delivery retry (cron poller + opportunistic): re-attempts due
 * queued/failed rows, claimed by pushing next_attempt_at forward so two
 * pollers cannot take the same row. At-least-once: a crash after SES
 * accepted but before the status write can duplicate one send; SES has
 * no idempotency key, so this is the stated tradeoff vs losing mail.
 */
export async function retryDueDeliveries(limit = 20): Promise<{ attempted: number; sent: number }> {
  const nowIso = new Date().toISOString();
  const db = supabaseAdmin as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        in: (
          c: string,
          v: string[],
        ) => {
          lte: (
            c: string,
            v: string,
          ) => {
            lt: (
              c: string,
              v: number,
            ) => {
              order: (
                c: string,
                o: object,
              ) => {
                limit: (n: number) => Promise<{ data: Record<string, unknown>[] | null }>;
              };
            };
          };
        };
      };
      update: (v: Record<string, unknown>) => {
        eq: (
          c: string,
          v: string,
        ) => {
          lte: (
            c: string,
            v: string,
          ) => {
            select: (c: string) => Promise<{ data: { id: string }[] | null }>;
          };
        };
      };
    };
  };
  const { data: due } = await db
    .from("emails")
    .select(
      "id, user_id, from_address, to_addresses, cc_addresses, bcc_addresses, subject, html, text_body, status, delivery_attempts, created_at",
    )
    .in("status", ["queued", "failed"])
    .lte("next_attempt_at", nowIso)
    .lt("delivery_attempts", MAX_DELIVERY_ATTEMPTS)
    .order("next_attempt_at", { ascending: true })
    .limit(limit);
  // Paused (or uncheckable) accounts wait; one lookup per account per run.
  const held = new Map<string, boolean>();
  const isHeld = async (userId: string) => {
    const known = held.get(userId);
    if (known !== undefined) return known;
    const value = await sendingPauseFor(userId).then(
      (reason) => reason !== null,
      () => true,
    );
    held.set(userId, value);
    return value;
  };
  let attempted = 0;
  let sent = 0;
  for (const row of due ?? []) {
    const attempts = Number(row["delivery_attempts"] ?? 0);
    const { data: claimed } = await db
      .from("emails")
      .update({
        delivery_attempts: attempts + 1,
        next_attempt_at: new Date(Date.now() + 10 * 60_000).toISOString(),
      })
      .eq("id", String(row["id"]))
      .lte("next_attempt_at", nowIso)
      .select("id");
    if (!claimed?.length) continue; // another poller took it
    if (await isHeld(String(row["user_id"]))) {
      // Not an attempt: keep the retry budget and look again in an hour.
      await updateEmailRow(String(row["id"]), {
        delivery_attempts: attempts,
        next_attempt_at: new Date(Date.now() + 60 * 60_000).toISOString(),
      });
      continue;
    }
    attempted += 1;
    // Footer again (idempotent): rows queued before 26 Dec 2026 also
    // carry Powered by Replay when their retry finally delivers.
    const input: SendEmailInput = withPoweredByFooter({
      from: String(row["from_address"]),
      to: row["to_addresses"] as string[],
      cc: (row["cc_addresses"] as string[]) ?? [],
      bcc: (row["bcc_addresses"] as string[]) ?? [],
      subject: String(row["subject"]),
      html: (row["html"] as string | null) ?? undefined,
      text: (row["text_body"] as string | null) ?? undefined,
    });
    const delivery = await deliverEmail(input);
    if (!delivery.configured) {
      // Engine still off: do not burn the attempt budget.
      await updateEmailRow(String(row["id"]), {
        delivery_attempts: attempts,
        next_attempt_at: new Date(Date.now() + 15 * 60_000).toISOString(),
      });
      continue;
    }
    if (delivery.ok) {
      sent += 1;
      await updateEmailRow(String(row["id"]), {
        status: "sent",
        provider_id: delivery.providerId,
        error: null,
        next_attempt_at: null,
      });
      await dispatchWebhooks(String(row["user_id"]), "email.sent", {
        email_id: row["id"],
        provider: delivery.provider,
        provider_id: delivery.providerId,
        from: input.from,
        to: input.to,
        subject: input.subject,
        created_at: row["created_at"],
      });
    } else {
      const exhausted = attempts + 1 >= MAX_DELIVERY_ATTEMPTS;
      await updateEmailRow(String(row["id"]), {
        status: "failed",
        error: delivery.error,
        next_attempt_at: exhausted
          ? null
          : new Date(
              Date.now() + (DELIVERY_RETRY_DELAYS_MS[attempts] ?? 30 * 60_000),
            ).toISOString(),
      });
      if (exhausted)
        await dispatchWebhooks(String(row["user_id"]), "email.failed", {
          email_id: row["id"],
          provider: delivery.provider,
          error: delivery.error,
          from: input.from,
          to: input.to,
          subject: input.subject,
          created_at: row["created_at"],
        });
    }
  }
  return { attempted, sent };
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

  // Sticky mark for the sending pause: later delivery events overwrite
  // status, and owners can delete suppressions. A complaint outranks a bounce.
  if (event.suppress.length || event.kind === "complaint") {
    const mark = supabaseAdmin
      .from("emails")
      .update({ reputation_event: event.kind === "complaint" ? "complaint" : "hard_bounce" })
      .eq("id", email.id);
    const { error } = await (event.kind === "complaint" ? mark : mark.is("reputation_event", null));
    if (error) console.error(`[emails] reputation mark failed: ${error.message}`);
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

/** Sending domains for the account only (MCP list_domains). */
export async function listDomains(caller: ApiCaller) {
  const { data } = await supabaseAdmin
    .from("domains")
    .select("name, status, verified_at")
    .eq("user_id", caller.userId)
    .order("created_at", { ascending: true });
  return data ?? [];
}

/** Suppressed addresses for the account only (MCP list_suppressions). */
export async function listSuppressions(caller: ApiCaller, limit = 20) {
  const db = supabaseAdmin as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (
          c: string,
          v: string,
        ) => {
          order: (
            c: string,
            o: object,
          ) => {
            limit: (n: number) => Promise<{
              data: { address: string; reason: string; created_at: string }[] | null;
            }>;
          };
        };
      };
    };
  };
  const { data } = await db
    .from("suppressions")
    .select("address, reason, created_at")
    .eq("user_id", caller.userId)
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 100));
  return data ?? [];
}
