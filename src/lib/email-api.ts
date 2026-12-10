import { z } from "zod";

export const MAX_RECIPIENTS = 50;
/** Free trial: at most this many emails total per customer account, no card. */
export const TRIAL_EMAIL_LIMIT = 200;

/** A new email is within the trial only while fewer than the limit already exist. */
export function isWithinTrialLimit(existingCount: number): boolean {
  return existingCount < TRIAL_EMAIL_LIMIT;
}
export const API_KEY_PREFIX = "rp_";
export const WEBHOOK_EVENTS = [
  "email.queued",
  "email.sent",
  "email.failed",
  "email.delivered",
  "email.bounced",
  "email.complained",
] as const;

const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Accepts "a@b.co" or "Name <a@b.co>" and returns the bare lower-cased address, or null. */
export function parseAddress(value: string): string | null {
  const trimmed = value.trim();
  const bracketed = /<([^<>]+)>\s*$/.exec(trimmed);
  const address = (bracketed?.[1] ?? trimmed).trim().toLowerCase();
  return ADDRESS.test(address) ? address : null;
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
  });

export type SendEmailInput = z.infer<typeof sendEmailSchema>;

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
        host.includes(".") &&
        !literal &&
        !host.endsWith(".local") &&
        !host.endsWith(".internal")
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
