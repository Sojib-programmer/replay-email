import { siteverifyVerdict, type SiteverifyResult } from "./turnstile";

/**
 * Server-only Turnstile verification for signup.
 *
 * Configured via Lovable Secrets:
 *   TURNSTILE_SECRET_KEY  secret of the `replay-email-signup` widget
 *
 * Unconfigured = rollout state before the secret ferry: verification is
 * skipped (`configured: false`) so signup cannot break. Once the secret
 * is set, a missing/invalid/expired token fails closed. Removing the
 * secret is the rollback.
 */

export type TurnstileEnv = {
  TURNSTILE_SECRET_KEY?: string;
};

export type TurnstileVerifyResult =
  | { configured: false; ok: true }
  | { configured: true; ok: true }
  | { configured: true; ok: false; errorCodes: string[] };

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function isTurnstileConfigured(env: TurnstileEnv = process.env): boolean {
  return Boolean(env.TURNSTILE_SECRET_KEY?.trim());
}

export async function verifyTurnstileToken(
  token: string | undefined,
  env: TurnstileEnv = process.env,
  fetchFn: typeof fetch = fetch,
  expectedAction?: string,
): Promise<TurnstileVerifyResult> {
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return { configured: false, ok: true };
  if (!token?.trim()) {
    return { configured: true, ok: false, errorCodes: ["missing-input-response"] };
  }

  let response: Response;
  try {
    response = await fetchFn(SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token.trim() }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return { configured: true, ok: false, errorCodes: ["siteverify-unreachable"] };
  }

  let payload: SiteverifyResult = {};
  try {
    payload = (await response.json()) as SiteverifyResult;
  } catch {
    return { configured: true, ok: false, errorCodes: ["siteverify-non-json"] };
  }

  const verdict = siteverifyVerdict(payload, expectedAction);
  return verdict.ok
    ? { configured: true, ok: true }
    : { configured: true, ok: false, errorCodes: verdict.errorCodes };
}
