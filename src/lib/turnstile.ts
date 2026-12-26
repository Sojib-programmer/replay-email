/**
 * Cloudflare Turnstile signup gate — client-safe constants and pure helpers.
 *
 * The sitekey is public by design (it ships in the page HTML), so the
 * production widget's sitekey is the default and `VITE_TURNSTILE_SITE_KEY`
 * can override it (or blank it out to disable the widget). The secret key
 * is server-only: see `turnstile.server.ts`. It lives in Lovable Secrets
 * as `TURNSTILE_SECRET_KEY` and must never appear in browser code or git.
 *
 * Rollout safety: the widget only renders on the hostnames registered on
 * the Cloudflare widget (replay.email, www.replay.email), so preview and
 * localhost signup are untouched. Server enforcement only starts once the
 * secret is ferried into Lovable Secrets; until then verification reports
 * "unconfigured" and signup proceeds exactly as before.
 */

export const TURNSTILE_ACTION = "signup";
export const TURNSTILE_LOGIN_ACTION = "login";

export const TURNSTILE_HOSTNAMES = ["replay.email", "www.replay.email"] as const;

/** Public sitekey of the `replay-email-signup` widget (Cloudflare, free). */
export const DEFAULT_TURNSTILE_SITE_KEY = "0x4AAAAAAG5oCEFoCDtQ2-n3";

export function turnstileSiteKey(
  envValue: string | undefined = import.meta.env["VITE_TURNSTILE_SITE_KEY"] as string | undefined,
): string {
  // An explicitly set (even empty) env value wins, so the widget can be
  // disabled from Lovable Secrets without a code change.
  if (envValue !== undefined) return envValue.trim();
  return DEFAULT_TURNSTILE_SITE_KEY;
}

/** The widget can only solve on hostnames registered in Cloudflare. */
export function turnstileActiveOn(hostname: string, siteKey: string): boolean {
  return siteKey.length > 0 && (TURNSTILE_HOSTNAMES as readonly string[]).includes(hostname);
}

export type SiteverifyResult = {
  success?: boolean;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
};

/** Pure verdict on a Cloudflare siteverify JSON body. */
export function siteverifyVerdict(
  payload: SiteverifyResult,
  expectedAction: string = TURNSTILE_ACTION,
): {
  ok: boolean;
  errorCodes: string[];
} {
  const errorCodes = payload["error-codes"] ?? [];
  if (payload.success !== true) return { ok: false, errorCodes };
  // Tokens minted for another action (e.g. the login widget sharing the
  // secret) must not pass a different gate.
  if (payload.action !== undefined && payload.action !== expectedAction) {
    return { ok: false, errorCodes: [...errorCodes, "action-mismatch"] };
  }
  return { ok: true, errorCodes };
}
