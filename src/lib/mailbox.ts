import { z } from "zod";

import { fromLocalPartSchema } from "./email-api";

/** Replay Mailbox pure rules. I/O in mailbox.server.ts.
 * Inbound is NOT live until SES receiving (receipt rule + S3/SNS relay
 * + MX) is set up; the ingest endpoint only stores verified relays. */

export const MAILBOX_FOLDERS = ["inbox", "sent", "drafts", "trash", "spam", "starred"] as const;
export type MailboxFolder = (typeof MAILBOX_FOLDERS)[number];
export type StoredFolder = Exclude<MailboxFolder, "drafts" | "starred">;

export const draftSchema = z.object({
  id: z.string().uuid().optional(),
  // From identity persists with the draft (21 Dec bug: reopening a draft
  // reset From to hello@<newest domain>). Server verifies fromDomain is
  // one of the account's verified domains before storing it.
  fromLocal: fromLocalPartSchema,
  fromDomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/)
    .optional(),
  to: z.string().trim().max(500).default(""),
  subject: z.string().trim().max(500).default(""),
  body: z.string().max(100_000).default(""),
  inReplyTo: z.string().trim().max(500).optional(),
});
export type DraftInput = z.infer<typeof draftSchema>;

export const mailboxSendSchema = z.object({
  domainId: z.string().uuid().optional(),
  fromLocal: fromLocalPartSchema,
  draftId: z.string().uuid().optional(),
  to: z.string().trim().min(3).max(500),
  subject: z.string().trim().min(1).max(500),
  body: z.string().trim().min(1).max(100_000),
  inReplyTo: z.string().trim().max(500).optional(),
});

export const inboundMailSchema = z.object({
  from: z.string().trim().min(3).max(500),
  to: z.array(z.string().trim().min(3).max(500)).min(1).max(50),
  cc: z.array(z.string().trim().min(3).max(500)).max(50).optional(),
  subject: z.string().max(500).default(""),
  text: z.string().max(500_000).default(""),
  html: z.string().max(1_000_000).optional(),
  messageId: z.string().trim().max(500).optional(),
  inReplyTo: z.string().trim().max(500).optional(),
  spamVerdict: z.enum(["PASS", "FAIL", "GRAY", "PROCESSING_FAILED"]).optional(),
  virusVerdict: z.enum(["PASS", "FAIL", "GRAY", "PROCESSING_FAILED"]).optional(),
  authVerdicts: z
    .object({
      spf: z.string().max(100).optional(),
      dkim: z.string().max(100).optional(),
      dmarc: z.string().max(100).optional(),
    })
    .optional(),
  attachments: z
    .array(
      z.object({
        filename: z.string().max(500),
        mimeType: z.string().max(200).optional(),
        size: z.number().int().nonnegative().max(100_000_000).optional(),
      }),
    )
    .max(50)
    .optional(),
});
export type InboundMail = z.infer<typeof inboundMailSchema>;

/** Constant-shape secret check (length + xor), no early exit on content. */
export function isValidInboundSecret(given: string | null, expected: string | undefined): boolean {
  if (!given || !expected) return false;
  let diff = given.length ^ expected.length;
  for (let i = 0; i < Math.max(given.length, expected.length); i++)
    diff |= (given.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  return diff === 0;
}

export function normalizeSubject(subject: string): string {
  return subject.replace(/^(\s*(re|fwd?|aw)\s*:\s*)+/i, "").trim().toLowerCase() || "(no subject)";
}

/** Thread key: reply chain first, else normalized subject. */
export function threadKeyFor(subject: string, inReplyTo?: string | null): string {
  const ref = inReplyTo?.trim().replace(/^<|>$/g, "");
  return ref ? `ref:${ref}` : `subj:${normalizeSubject(subject)}`;
}

export function snippetOf(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** SES verdicts decide folder; virus FAIL is quarantined to spam, never inbox. */
export function inboundFolder(mail: Pick<InboundMail, "spamVerdict" | "virusVerdict">): StoredFolder {
  return mail.spamVerdict === "FAIL" || mail.virusVerdict === "FAIL" ? "spam" : "inbox";
}

export type MailboxMessage = {
  id: string;
  folder: StoredFolder;
  thread_key: string;
  message_id: string | null;
  from_address: string;
  to_addresses: string[];
  subject: string;
  body_text: string;
  snippet: string;
  is_read: boolean;
  is_starred: boolean;
  created_at: string;
};

export function inFolder(m: MailboxMessage, folder: MailboxFolder): boolean {
  if (folder === "starred") return m.is_starred && m.folder !== "trash";
  if (folder === "drafts") return false;
  return m.folder === folder;
}

export function matchesSearch(m: MailboxMessage, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [m.subject, m.from_address, m.to_addresses.join(" "), m.snippet, m.body_text]
    .join(" ")
    .toLowerCase()
    .includes(q);
}

export type ThreadGroup = { key: string; subject: string; messages: MailboxMessage[]; unread: number; latest: string };

/** Group newest-first messages into threads, threads sorted by latest. */
export function groupThreads(messages: readonly MailboxMessage[]): ThreadGroup[] {
  const map = new Map<string, MailboxMessage[]>();
  for (const m of messages) map.set(m.thread_key, [...(map.get(m.thread_key) ?? []), m]);
  return [...map.entries()]
    .map(([key, msgs]) => {
      const sorted = [...msgs].sort((a, b) => a.created_at.localeCompare(b.created_at));
      const last = sorted[sorted.length - 1]!;
      return {
        key,
        subject: last.subject || "(no subject)",
        messages: sorted,
        unread: sorted.filter((m) => !m.is_read && m.folder === "inbox").length,
        latest: last.created_at,
      };
    })
    .sort((a, b) => b.latest.localeCompare(a.latest));
}

/** Honest inbound state: receiving is managed setup, not self-serve
 * live. Banner shows until inbound mail has actually arrived for the
 * account (inbox/spam rows prove the relay works for them). */
export function shouldShowInboundBanner(messages: readonly MailboxMessage[]): boolean {
  return !messages.some((m) => m.folder === "inbox" || m.folder === "spam");
}

export const INBOUND_BANNER =
  "Receiving is not switched on for this mailbox yet — outbound only today. Replies to mail you send here will not arrive in this inbox until receiving (MX + relay) is set up for your domain. Ask us to enable it; sending and drafts work now.";

/** Fold long threads: keep first + last two, hide the middle. */
export function foldThread<T>(messages: readonly T[], expanded: boolean): { visible: T[]; hidden: number } {
  if (expanded || messages.length <= 3) return { visible: [...messages], hidden: 0 };
  return {
    visible: [messages[0]!, ...messages.slice(-2)],
    hidden: messages.length - 3,
  };
}

export function replySubject(subject: string): string {
  return /^re\s*:/i.test(subject.trim()) ? subject : `Re: ${subject || "(no subject)"}`;
}

/** Anti-abuse allowance: free/trial = 1 mailbox (own), paid = more. */
export function mailboxAllowance(plan: "trial" | "launch" | "starter" | "growth", paidActive: boolean) {
  if (!paidActive || plan === "trial") return { mailboxes: 1, drafts: 20, storedMessages: 1000, sendsPerDay: 150 };
  if (plan === "growth") return { mailboxes: 10, drafts: 1000, storedMessages: 100_000, sendsPerDay: 5000 };
  if (plan === "launch") return { mailboxes: 2, drafts: 100, storedMessages: 10_000, sendsPerDay: 500 };
  return { mailboxes: 3, drafts: 200, storedMessages: 20_000, sendsPerDay: 1000 };
}
/** Mailbox allowance counts domains actually used as mailboxes
 * (sent from / received at), first-come — NOT the oldest verified
 * domains. The old oldest-first rule silently blocked e.g.
 * enquiry@tx.cyber.bd (11th verified domain) on a 3-mailbox plan
 * while the UI offered every verified domain (21 Dec bug). */
export function mailboxDomainAllowed(
  usedMailboxDomains: readonly string[],
  domain: string,
  allowance: { mailboxes: number },
): boolean {
  const used = [...new Set(usedMailboxDomains.map((d) => d.toLowerCase()))];
  return used.includes(domain.toLowerCase()) || used.length < allowance.mailboxes;
}

/** A provider-level failure is not a successful mailbox send: the
 * draft must be kept and the error surfaced, never saved as Sent.
 * The exact provider reason is mapped to a plain action — never the
 * raw provider/identity internals (29 Dec: tx.interactalk.com was
 * verified in Replay but its sending identity was not yet activated,
 * and the generic message sent the user hunting). */
export function mailboxSendOutcome(
  status: "queued" | "sent" | "failed",
  providerError?: string | null,
  fromDomain?: string,
): { ok: boolean; error?: string } {
  if (status !== "failed") return { ok: true };
  const raw = providerError ?? "";
  if (/not authorized to perform|AccessDenied|identity.*not.*(verified|found)|not verified/i.test(raw))
    return {
      ok: false,
      error: `Sending is not activated for ${fromDomain ?? "this From domain"} yet — the domain is verified, but its sending permission is still pending on our side. Your draft is kept. Send from another verified domain, or ask us to activate this one.`,
    };
  if (/suppressed|bounce|complaint/i.test(raw))
    return {
      ok: false,
      error:
        "That recipient is suppressed (a previous bounce or complaint), so we did not send. Your draft is kept — check Suppressions, then try another address.",
    };
  return {
    ok: false,
    error:
      "Sending failed at the provider. Your draft is kept — check the From domain under Domains, then try again. The email log has the exact reason.",
  };
}

/** Receiving setup shown in the mailbox: the exact MX a domain owner
 * adds so replies land in this inbox. Managed activation — pointing
 * MX here before we enable the domain stores nothing, so the copy
 * says ask first. Never break existing root mail blindly. */
export const RECEIVING_MX = { priority: 10, host: "inbound-smtp.eu-north-1.amazonaws.com" } as const;
export const RECEIVING_SETUP =
  "Receiving is enabled per domain by us (managed setup). Ask us to enable your domain first — then add the MX record below and replies land in this inbox. Do not replace existing MX records until we confirm, or your current mail will break.";
