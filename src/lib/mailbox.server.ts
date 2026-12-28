import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { acceptEmail } from "./email-api.server";
import { poweredByText } from "./powered-by";
import { fromAddress, parseAddress, type FromLocalPart } from "./email-api";
import {
  inboundFolder,
  mailboxAllowance,
  mailboxDomainAllowed,
  mailboxSendOutcome,
  snippetOf,
  threadKeyFor,
  type DraftInput,
  type InboundMail,
} from "./mailbox";

/* mailbox_* tables ship via docs/mailbox-migration.sql; untyped client
 * until Lovable regenerates types. All writes scoped to verified userId,
 * except ingest which resolves owner from a verified domain. */
type Row = Record<string, unknown>;
type Q = {
  select: (c: string) => Q;
  insert: (v: Row) => Q;
  update: (v: Row) => Q;
  upsert: (v: Row, o: { onConflict: string }) => Promise<{ error: { message: string } | null }>;
  delete: () => Q;
  eq: (c: string, v: string) => Q;
  gte: (c: string, v: string) => Q;
  single: () => Promise<{ data: Row | null; error: { message: string } | null }>;
  maybeSingle: () => Promise<{ data: Row | null; error: { message: string } | null }>;
  then: Promise<{ data: Row[] | null; error: { message: string } | null }>["then"];
};
const db = supabaseAdmin as unknown as { from: (t: string) => Q };

async function touchThread(userId: string, key: string, subject: string) {
  await db
    .from("mailbox_threads")
    .upsert(
      { user_id: userId, thread_key: key, subject, last_at: new Date().toISOString() },
      { onConflict: "user_id,thread_key" },
    );
}

async function allowanceFor(userId: string) {
  const { getAccountPlan } = await import("./plan.server");
  const { isPaidActive } = await import("./plan");
  const plan = await getAccountPlan(userId);
  return mailboxAllowance(plan?.plan ?? "trial", isPaidActive(plan));
}
async function verifiedDomains(userId: string): Promise<string[]> {
  const { data } = await supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", userId)
    .eq("status", "verified")
    .order("verified_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  return (data ?? []).map((d) => d.name as string);
}

/** Domains already used as mailboxes: sender domain of Sent copies +
 * recipient domains of stored inbound. Allowance is first-come. */
async function usedMailboxDomains(userId: string): Promise<string[]> {
  const { data } = await db
    .from("mailbox_messages")
    .select("folder, from_address, to_addresses")
    .eq("user_id", userId);
  const used = new Set<string>();
  for (const row of (data ?? []) as Row[]) {
    if (row["folder"] === "sent") {
      const d = parseAddress(String(row["from_address"] ?? ""))?.split("@")[1];
      if (d) used.add(d);
    } else {
      for (const to of (row["to_addresses"] as string[] | null) ?? []) {
        const d = parseAddress(to)?.split("@")[1];
        if (d) used.add(d);
      }
    }
  }
  return [...used];
}

function allowanceError(allow: { mailboxes: number }, used: string[], domain: string) {
  return {
    ok: false as const,
    error: `Your plan includes ${allow.mailboxes} mailbox domain${allow.mailboxes === 1 ? "" : "s"} and ${used.length} ${used.length === 1 ? "is" : "are"} already in use (${used.join(", ")}). ${domain} is not one of them — upgrade or send from an in-use domain.`,
  };
}

export async function saveDraftFor(userId: string, input: DraftInput) {
  if (!input.id) {
    const allow = await allowanceFor(userId);
    const { data: existing } = await db.from("mailbox_drafts").select("id").eq("user_id", userId);
    if (((existing as unknown[] | null)?.length ?? 0) >= allow.drafts)
      return {
        ok: false as const,
        error: `Draft limit reached (${allow.drafts}). Upgrade for more.`,
      };
  }
  if (input.fromDomain && !(await verifiedDomains(userId)).includes(input.fromDomain))
    return {
      ok: false as const,
      error: `From domain ${input.fromDomain} is not verified on your account.`,
    };
  const row = {
    user_id: userId,
    from_local: input.fromLocal,
    from_domain: input.fromDomain ?? null,
    to_address: input.to,
    subject: input.subject,
    body: input.body,
    in_reply_to: input.inReplyTo ?? null,
    updated_at: new Date().toISOString(),
  };
  if (input.id) {
    const { data, error } = await db
      .from("mailbox_drafts")
      .update(row)
      .eq("id", input.id)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle();
    if (error || !data) return { ok: false as const, error: "Draft not found." };
    return { ok: true as const, id: data["id"] as string };
  }
  const { data, error } = await db.from("mailbox_drafts").insert(row).select("id").single();
  if (error || !data) return { ok: false as const, error: "Mailbox storage is not available yet." };
  return { ok: true as const, id: data["id"] as string };
}

export async function deleteDraftFor(userId: string, id: string) {
  const { error } = await db.from("mailbox_drafts").delete().eq("id", id).eq("user_id", userId);
  return error ? { ok: false as const, error: "Could not delete draft." } : { ok: true as const };
}

export async function updateMessageFor(
  userId: string,
  id: string,
  patch: {
    isRead?: boolean | undefined;
    isStarred?: boolean | undefined;
    folder?: "inbox" | "trash" | "spam" | undefined;
  },
) {
  const row: Row = {};
  if (patch.isRead !== undefined) row["is_read"] = patch.isRead;
  if (patch.isStarred !== undefined) row["is_starred"] = patch.isStarred;
  if (patch.folder) {
    row["folder"] = patch.folder;
    // Trash retention counts from when it entered trash, not created_at
    // (retention migration adds trashed_at; retry without it pre-migration).
    row["trashed_at"] = patch.folder === "trash" ? new Date().toISOString() : null;
  }
  const attempt = (values: Row) =>
    db
      .from("mailbox_messages")
      .update(values)
      .eq("id", id)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle();
  let { data, error } = await attempt(row);
  if (error && "trashed_at" in row && /trashed_at/.test(error.message)) {
    const { trashed_at: _dropped, ...withoutTrashedAt } = row;
    ({ data, error } = await attempt(withoutTrashedAt));
  }
  if (error || !data) return { ok: false as const, error: "Message not found." };
  return { ok: true as const };
}

/** Send from mailbox via existing acceptEmail; save Sent copy; drop draft. */
export async function sendMailboxFor(
  userId: string,
  input: {
    domainId?: string | undefined;
    fromLocal?: FromLocalPart | undefined;
    draftId?: string | undefined;
    to: string;
    subject: string;
    body: string;
    inReplyTo?: string | undefined;
  },
) {
  let q = supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", userId)
    .eq("status", "verified");
  if (input.domainId) q = q.eq("id", input.domainId);
  const { data: domain } = await q
    .order("verified_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (!domain) return { ok: false as const, error: "Verify a domain under Domains first." };
  const allow = await allowanceFor(userId);
  const used = await usedMailboxDomains(userId);
  if (!mailboxDomainAllowed(used, domain.name, allow))
    return allowanceError(allow, used, domain.name);
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const { data: sentToday } = await db
    .from("mailbox_messages")
    .select("id")
    .eq("user_id", userId)
    .eq("folder", "sent")
    .gte("created_at", dayStart.toISOString());
  if (((sentToday as unknown[] | null)?.length ?? 0) >= allow.sendsPerDay)
    return {
      ok: false as const,
      error: `Daily sending limit reached (${allow.sendsPerDay}/day). Try tomorrow or upgrade.`,
    };
  const to = input.to
    .split(/[,;]/)
    .map((s) => parseAddress(s))
    .filter(Boolean) as string[];
  if (!to.length) return { ok: false as const, error: "Enter a valid recipient." };
  const from = fromAddress(input.fromLocal ?? "hello", domain.name);
  const result = await acceptEmail(
    { userId, keyId: null },
    { from, to, subject: input.subject, text: input.body },
  );
  if (!result.ok) return { ok: false as const, error: result.message };
  const outcome = mailboxSendOutcome(result.status, result.error, domain.name);
  if (!outcome.ok)
    return {
      ok: false as const,
      error: outcome.error!,
      id: result.id,
      status: result.status,
      from,
    };
  const key = threadKeyFor(input.subject, input.inReplyTo);
  await db.from("mailbox_messages").insert({
    user_id: userId,
    folder: "sent",
    thread_key: key,
    message_id: result.id,
    in_reply_to: input.inReplyTo ?? null,
    from_address: from,
    to_addresses: to,
    subject: input.subject,
    // Sent copy matches what acceptEmail delivered, footer included.
    body_text: poweredByText(input.body),
    snippet: snippetOf(input.body),
    is_read: true,
  });
  await touchThread(userId, key, input.subject);
  if (input.draftId) await deleteDraftFor(userId, input.draftId);
  return { ok: true as const, id: result.id, status: result.status, from };
}

/** Inbound relay ingest (29 Dec 2026 fan-out). Every recipient whose
 * domain is verified gets a copy under that domain's owner — multi-
 * recipient mail no longer lands only with the first recipient.
 * Unknown domains store nothing. Duplicate message_id per owner is a
 * no-op. Stored-message plan quota is enforced on ingest. */
export async function ingestInbound(mail: InboundMail) {
  const recipients = [...new Set(mail.to.map((t) => parseAddress(t)).filter(Boolean) as string[])];
  if (!recipients.length) return { ok: false, status: 400, error: "No valid recipient" };
  const domainsWanted = [...new Set(recipients.map((r) => r.split("@")[1]!))];
  const owners = new Map<string, string[]>(); // userId -> recipient addresses
  for (const domainName of domainsWanted) {
    const { data: domain } = await supabaseAdmin
      .from("domains")
      .select("user_id, name")
      .eq("name", domainName)
      .eq("status", "verified")
      .maybeSingle();
    if (!domain) continue;
    const userId = domain.user_id as string;
    const mine = recipients.filter((r) => r.split("@")[1] === domainName);
    owners.set(userId, [...(owners.get(userId) ?? []), ...mine]);
  }
  if (!owners.size) return { ok: false, status: 404, error: "No verified mailbox domain" };

  const key = threadKeyFor(mail.subject, mail.inReplyTo);
  const folder = inboundFolder(mail);
  const attachmentNote = mail.attachments?.length
    ? `\n\n[Attachments not stored yet: ${mail.attachments.map((a) => a.filename).join(", ")}]`
    : "";
  const stored: string[] = [];
  let duplicates = 0;
  let blocked = 0;
  for (const [userId, mine] of owners) {
    const allow = await allowanceFor(userId);
    const used = await usedMailboxDomains(userId);
    if (!mine.every((r) => mailboxDomainAllowed(used, r.split("@")[1]!, allow))) {
      blocked++;
      continue;
    }
    const { data: existingRows } = await db
      .from("mailbox_messages")
      .select("id")
      .eq("user_id", userId);
    if (((existingRows as unknown[] | null)?.length ?? 0) >= allow.storedMessages) {
      blocked++;
      continue;
    }
    if (mail.messageId) {
      const { data: existing } = await db
        .from("mailbox_messages")
        .select("id")
        .eq("user_id", userId)
        .eq("message_id", mail.messageId)
        .maybeSingle();
      if (existing) {
        duplicates++;
        stored.push(existing["id"] as string);
        continue;
      }
    }
    const row: Row = {
      user_id: userId,
      folder,
      thread_key: key,
      message_id: mail.messageId ?? null,
      in_reply_to: mail.inReplyTo ?? null,
      from_address: parseAddress(mail.from) ?? mail.from,
      to_addresses: recipients,
      subject: mail.subject,
      body_text: mail.text + attachmentNote,
      body_html: mail.html ?? null,
      snippet: snippetOf(mail.text),
      spam_verdict: mail.spamVerdict ?? null,
      cc_addresses: (mail.cc ?? []).map((c) => parseAddress(c)).filter(Boolean),
      virus_verdict: mail.virusVerdict ?? null,
      auth_verdicts: mail.authVerdicts ?? null,
      attachments_meta: mail.attachments ?? [],
    };
    let { data, error } = await db.from("mailbox_messages").insert(row).select("id").single();
    if (error && /cc_addresses|virus_verdict|auth_verdicts|attachments_meta/.test(error.message)) {
      // Pre-migration fallback: store the message, drop the new columns.
      const { cc_addresses: _cc, virus_verdict: _v, auth_verdicts: _a, attachments_meta: _m, ...base } = row;
      ({ data, error } = await db.from("mailbox_messages").insert(base).select("id").single());
    }
    if (error || !data) return { ok: false, status: 500, error: "Could not store message" };
    stored.push(data["id"] as string);
    await touchThread(userId, key, mail.subject);
  }
  if (!stored.length)
    return { ok: false, status: 403, error: "Mailbox limit for plan" };
  return {
    ok: true,
    status: duplicates === stored.length ? 200 : 201,
    duplicate: duplicates === stored.length,
    id: stored[0],
    stored: stored.length,
    blocked,
    folder,
  };
}
