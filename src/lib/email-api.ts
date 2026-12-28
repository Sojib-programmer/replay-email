import { z } from "zod";

export const MAX_RECIPIENTS = 50;
/** Free trial: at most this many emails total per customer account, no card. */
export const TRIAL_EMAIL_LIMIT = 200;
/** Unpaid accounts: distinct recipients per rolling 24h, not counting the
 *  account's own confirmed address or addresses on its verified domains.
 *  Enforced atomically in Postgres by replay_claim_send_capped. */
export const TRIAL_OUTSIDE_RECIPIENTS_PER_DAY = 25;

/** Trial counts recipients (to+cc+bcc), not messages: one send to 50 people uses 50. */
export function recipientCount(input: {
  to: readonly string[];
  cc?: readonly string[] | undefined;
  bcc?: readonly string[] | undefined;
}): number {
  return input.to.length + (input.cc?.length ?? 0) + (input.bcc?.length ?? 0);
}

export function isWithinTrialLimit(existingRecipients: number, newRecipients = 1): boolean {
  return existingRecipients + newRecipients <= TRIAL_EMAIL_LIMIT;
}

/** Trial per-account send rate cap; paid tiers are higher — see
 * rateLimitForPlan in plan.ts (Launch 120, Starter 300, Growth 600/min).
 * Enforced atomically in Postgres, not in-process. */
export const RATE_LIMIT = { max: 30, windowMs: 60_000 } as const;
export function isRateLimited(
  timestamps: readonly number[],
  now: number,
  max: number = RATE_LIMIT.max,
  windowMs: number = RATE_LIMIT.windowMs,
): boolean {
  return timestamps.filter((t) => now - t < windowMs).length >= max;
}

export const idempotencyKeySchema = z.string().trim().min(1).max(255);
export const API_KEY_PREFIX = "rp_";
export const WEBHOOK_EVENTS = [
  "email.queued",
  "email.sent",
  "email.failed",
  "email.delivered",
  "email.bounced",
  "email.complained",
] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];
export const webhookEventsSchema = z
  .array(z.enum(WEBHOOK_EVENTS))
  .min(1, "Select at least one event")
  .transform((events) => [...new Set(events)]);

const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Accepts "a@b.co" or "Name <a@b.co>" and returns the bare lower-cased address, or null. */
export function parseAddress(value: string): string | null {
  const trimmed = value.trim();
  const bracketed = /<([^<>]+)>\s*$/.exec(trimmed);
  const address = (bracketed?.[1] ?? trimmed).trim().toLowerCase();
  return ADDRESS.test(address) ? address : null;
}

/** Recipients (bare, lower-cased) that appear on the suppression list. */
export function suppressedRecipients(
  input: {
    to: readonly string[];
    cc?: readonly string[] | undefined;
    bcc?: readonly string[] | undefined;
  },
  suppressed: readonly string[],
): string[] {
  const blocked = new Set(suppressed.map((a) => a.trim().toLowerCase()));
  return [...input.to, ...(input.cc ?? []), ...(input.bcc ?? [])]
    .map((a) => parseAddress(a))
    .filter((a): a is string => a !== null && blocked.has(a));
}

export function senderDomain(from: string): string | null {
  return parseAddress(from)?.split("@")[1] ?? null;
}

/** A sender is allowed only when its domain exactly matches one the account has verified. */
export function isSenderAllowed(from: string, verifiedDomains: readonly string[]): boolean {
  const domain = senderDomain(from);
  return domain !== null && verifiedDomains.includes(domain);
}

const address = z
  .string()
  .max(320)
  .refine((v) => parseAddress(v) !== null, "Invalid email address");

export const sendEmailSchema = z
  .object({
    from: address,
    to: z
      .union([
        address,
        z
          .array(address)
          .min(1, "At least one recipient is required")
          .max(MAX_RECIPIENTS, `At most ${MAX_RECIPIENTS} recipients per email`),
      ])
      .transform((v) => (Array.isArray(v) ? v : [v])),
    cc: z.array(address).max(MAX_RECIPIENTS).optional(),
    bcc: z.array(address).max(MAX_RECIPIENTS).optional(),
    reply_to: address.optional(),
    subject: z.string().min(1, "Subject is required").max(998),
    html: z.string().max(500_000).optional(),
    text: z.string().max(500_000).optional(),
  })
  .refine((d) => Boolean(d.html) || Boolean(d.text), {
    message: "Provide html or text",
    path: ["html"],
  })
  // SES caps a message at 50 recipients across To+CC+BCC combined,
  // not 50 per field (21 Dec 2026 audit P1).
  .refine((d) => recipientCount(d) <= MAX_RECIPIENTS, {
    message: `At most ${MAX_RECIPIENTS} recipients per email across to, cc and bcc combined`,
    path: ["to"],
  });

export type SendEmailInput = z.infer<typeof sendEmailSchema>;

/** Dashboard Compose: recipients typed as one field, comma/semicolon/newline separated. */
export function parseComposeRecipients(value: string): string[] {
  const seen = new Set<string>();
  for (const part of value.split(/[,;\n]+/)) {
    const parsed = parseAddress(part);
    if (parsed) seen.add(parsed);
  }
  return [...seen];
}

/** Safe From local parts for Compose/Mailbox. Free-form locals are never
 * accepted from the dashboard: only these role addresses on a domain the
 * account has verified. Default hello keeps old clients safe. */
export const FROM_LOCAL_PARTS = ["hello", "enquiry", "support"] as const;
export type FromLocalPart = (typeof FROM_LOCAL_PARTS)[number];
export const fromLocalPartSchema = z.enum(FROM_LOCAL_PARTS).default("hello");
export function fromAddress(local: FromLocalPart, domainName: string): string {
  return `${local}@${domainName}`;
}

export const composeEmailSchema = z.object({
  domainId: z.string().uuid().optional(),
  fromLocal: fromLocalPartSchema,
  to: z
    .string()
    .trim()
    .min(1, "Recipient is required")
    .max(10_000)
    .refine(
      (v) =>
        v
          .split(/[,;\n]+/)
          .map((p) => p.trim())
          .filter(Boolean)
          .every((p) => parseAddress(p) !== null),
      "Enter valid email address(es), separated by commas",
    )
    .transform(parseComposeRecipients)
    .refine((v) => v.length >= 1, "Recipient is required")
    .refine((v) => v.length <= MAX_RECIPIENTS, `At most ${MAX_RECIPIENTS} recipients per email`),
  subject: z.string().trim().min(1, "Subject is required").max(998),
  text: z.string().trim().min(1, "Message is required").max(500_000),
});

export type ComposeEmailInput = z.infer<typeof composeEmailSchema>;

/** Compose sends as <hello|enquiry|support>@<verified domain>, plain text only. */
export function buildComposeEmail(
  domainName: string,
  input: Omit<ComposeEmailInput, "domainId">,
): SendEmailInput {
  return {
    from: fromAddress(input.fromLocal ?? "hello", domainName),
    to: input.to,
    subject: input.subject,
    text: input.text,
  };
}

export const domainNameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
    "Enter a domain like mail.example.com",
  );

export const webhookUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => {
    try {
      const url = new URL(v);
      const host = url.hostname;
      const literal = /^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[");
      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        host.includes(".") &&
        !literal &&
        host !== "localhost" &&
        !host.endsWith(".localhost") &&
        !host.endsWith(".local") &&
        !host.endsWith(".internal") &&
        !host.endsWith(".home.arpa")
      );
    } catch {
      return false;
    }
  }, "Enter a public https:// URL");

export function verificationRecord(domain: string, token: string) {
  return { type: "TXT", host: `_replay.${domain}`, value: `replay-verify=${token}` };
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(bytes = 24): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)).buffer);
}

export function generateApiKey(): string {
  return `${API_KEY_PREFIX}${randomToken(24)}`;
}

export async function hashApiKey(key: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)));
}

/** Signature for a webhook delivery: HMAC-SHA256 over `${timestamp}.${body}`, hex. */
export async function signWebhook(
  secret: string,
  timestamp: number,
  body: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`)),
  );
}

/** The account's own address, only when the auth record marks it confirmed.
 *  Test emails go nowhere else: an unconfirmed address may be someone else's. */
export function confirmedAccountEmail(
  user: { email?: string | null | undefined; email_confirmed_at?: string | null | undefined } | null | undefined,
): string | null {
  const email = user?.email?.trim();
  return email && user?.email_confirmed_at ? email : null;
}
