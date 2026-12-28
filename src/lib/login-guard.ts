/**
 * Password sign-in throttling rules — pure helpers, client-safe.
 * Enforcement lives in login-guard.server.ts; this module only decides.
 *
 * - After 2 failures in the window, a Turnstile challenge is required.
 * - Failures 3/4/5 add a progressive server delay (1s/2s/4s).
 * - 5 failures within 15 minutes locks further attempts for 15 minutes
 *   from the last failure. Locks bind to the network the failures came
 *   from (this email from this IP, or the IP alone at a higher count),
 *   never to the email by itself: anyone can type someone else's email,
 *   so an email-wide lock would let strangers shut the owner out.
 * - Failures on the email from other networks only add the challenge.
 * - 10 failures locks for 60 minutes and the generic message points at
 *   password reset (a true reset-required hard lock needs an auth hook
 *   Replay does not run yet, so the lock is time-boxed instead).
 * Every failure returns the same generic message: no enumeration.
 */

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const CHALLENGE_AFTER_FAILURES = 2;
export const LOCK_AFTER_FAILURES = 5;
/** One IP can be a whole office, so it locks only well above one person. */
export const IP_LOCK_AFTER_FAILURES = 20;
export const LOCK_MS = 15 * 60 * 1000;
export const HARD_LOCK_AFTER_FAILURES = 10;
export const HARD_LOCK_MS = 60 * 60 * 1000;

export const GENERIC_LOGIN_ERROR =
  "Invalid credentials or account temporarily locked. Try again later or reset your password.";

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type LoginGate =
  | { allowed: true; challengeRequired: boolean }
  | { allowed: false; retryAfterSeconds: number };

export type FailureCount = { failures: number; lastFailureAt: number | null };

/** The rule for one attempt. `pair` = this email from this IP. */
export function signInGate(input: {
  pair: FailureCount;
  ip: FailureCount;
  emailFailures: number;
  now: number;
}): LoginGate {
  const pairGate = loginGate({ ...input.pair, now: input.now });
  if (!pairGate.allowed) return pairGate;
  if (input.ip.failures >= IP_LOCK_AFTER_FAILURES && input.ip.lastFailureAt !== null) {
    const lockedUntil = input.ip.lastFailureAt + LOCK_MS;
    if (input.now < lockedUntil)
      return { allowed: false, retryAfterSeconds: Math.ceil((lockedUntil - input.now) / 1000) };
  }
  return {
    allowed: true,
    challengeRequired:
      Math.max(input.pair.failures, input.ip.failures, input.emailFailures) >=
      CHALLENGE_AFTER_FAILURES,
  };
}

/** Lock ladder for one counter; `lastFailureAt` = epoch ms of the latest. */
export function loginGate(input: {
  failures: number;
  lastFailureAt: number | null;
  now: number;
}): LoginGate {
  const { failures, lastFailureAt, now } = input;
  if (lastFailureAt !== null) {
    const lockMs =
      failures >= HARD_LOCK_AFTER_FAILURES
        ? HARD_LOCK_MS
        : failures >= LOCK_AFTER_FAILURES
          ? LOCK_MS
          : 0;
    if (lockMs > 0) {
      const lockedUntil = lastFailureAt + lockMs;
      if (now < lockedUntil) {
        return { allowed: false, retryAfterSeconds: Math.ceil((lockedUntil - now) / 1000) };
      }
    }
  }
  return { allowed: true, challengeRequired: failures >= CHALLENGE_AFTER_FAILURES };
}

/** Progressive delay applied before answering a failed attempt. */
export function loginFailureDelayMs(failuresIncludingThis: number): number {
  if (failuresIncludingThis >= 5) return 4000;
  if (failuresIncludingThis === 4) return 2000;
  if (failuresIncludingThis === 3) return 1000;
  return 0;
}
