/**
 * Dashboard session lifetime rules — pure helpers, client-safe.
 *
 * The dashboard can mint live API keys and change sending domains, so an
 * unattended tab must not stay signed in forever:
 * - idle timeout after 30 minutes without activity, with a 2-minute
 *   countdown warning first;
 * - absolute cap 12 hours after the session started, activity or not.
 *
 * Activity and logout are synced across tabs with BroadcastChannel
 * (see components/session-guard.tsx).
 */

export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const IDLE_WARNING_MS = 2 * 60 * 1000;
export const ABSOLUTE_SESSION_MS = 12 * 60 * 60 * 1000;
export const SESSION_CHANNEL = "replay:session";
export const SESSION_START_KEY = "replay:session-start";

export type SessionVerdict =
  | { state: "ok" }
  | { state: "warn"; secondsLeft: number }
  | { state: "expired"; reason: "timeout" | "absolute" };

export function evaluateSession(input: {
  now: number;
  lastActivity: number;
  sessionStart: number;
}): SessionVerdict {
  if (input.now - input.sessionStart >= ABSOLUTE_SESSION_MS) {
    return { state: "expired", reason: "absolute" };
  }
  const idleFor = input.now - input.lastActivity;
  if (idleFor >= IDLE_TIMEOUT_MS) return { state: "expired", reason: "timeout" };
  const msLeft = IDLE_TIMEOUT_MS - idleFor;
  if (msLeft <= IDLE_WARNING_MS) {
    return { state: "warn", secondsLeft: Math.ceil(msLeft / 1000) };
  }
  return { state: "ok" };
}

/** Decode a JWT payload without verifying it (display/lifetime use only). */
export function decodeJwtClaims(token: string): Record<string, unknown> | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * When this sign-in started, in epoch ms. Prefers claims that survive
 * token refresh (`auth_time`, then the `amr` authentication timestamp);
 * `iat` is NOT used because refresh re-issues it. Falls back to the
 * stored first-seen time for this user.
 */
export function sessionStartMs(
  claims: Record<string, unknown> | null,
  stored: { userId: string; start: number } | null,
  userId: string,
  now: number,
): number {
  const authTime = claims?.["auth_time"];
  if (typeof authTime === "number" && authTime > 0) return authTime * 1000;
  const amr = claims?.["amr"];
  if (Array.isArray(amr)) {
    for (const entry of amr) {
      if (entry && typeof entry === "object") {
        const ts = (entry as Record<string, unknown>)["timestamp"];
        if (typeof ts === "number" && ts > 0) return ts * 1000;
      }
    }
  }
  if (stored && stored.userId === userId && stored.start <= now) return stored.start;
  return now;
}
