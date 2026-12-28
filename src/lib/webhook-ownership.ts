/** Webhook ownership rules, pure. Replay posts events only to endpoints that
 *  proved they want them, so an account cannot aim traffic at someone else's
 *  site. Two proofs: the host sits under a domain the account already
 *  verified by DNS, or the endpoint received a one-time code. */

export const MAX_WEBHOOKS = 10;
export const MAX_CHALLENGES_PER_HOUR = 10;
export const CHALLENGE_TTL_MS = 60 * 60_000;
export const CHALLENGE_EVENT = "endpoint.verification";

export function isOwnWebhookHost(url: string, verifiedDomains: readonly string[]): boolean {
  const host = new URL(url).hostname.toLowerCase();
  return verifiedDomains.some((d) => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`));
}

/** The reply must be the code alone or {"challenge": code}. Services that
 *  echo whole requests back therefore never count as consent. */
export function isChallengeReply(body: string, code: string): boolean {
  const text = body.trim();
  if (text === code) return true;
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed === code) return true;
    if (!parsed || typeof parsed !== "object") return false;
    return Object.keys(parsed).length === 1 && "challenge" in parsed && parsed.challenge === code;
  } catch {
    return false;
  }
}
