/**
 * Password sign-in throttling rules — pure helpers, client-safe.
 * Enforcement lives in login-guard.server.ts; this module only decides.
 *
 * - After 2 failures in the window, a Turnstile challenge is required.
 * - Failures 3/4/5 add a progressive server delay (1s/2s/4s).
 * - 5 failures within 15 minutes locks further attempts for 15 minutes
 *   from the last failure.
 * - 10 failures locks for 60 minutes and the generic message points at
 *   password reset (a true reset-required hard lock needs an auth hook
 *   Replay does not run yet, so the lock is time-boxed instead).
 * Every failure returns the same generic message: no enumeration.
 */

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const CHALLENGE_AFTER_FAILURES = 2;
export const LOCK_AFTER_FAILURES = 5;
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

/**
 * `failures` = failures in the current window (max of per-email and
 * per-IP counts), `lastFailureAt` = epoch ms of the most recent one.
 */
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
