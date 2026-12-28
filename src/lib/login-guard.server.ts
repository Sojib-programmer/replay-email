import {
  GENERIC_LOGIN_ERROR,
  LOGIN_WINDOW_MS,
  loginFailureDelayMs,
  normalizeLoginEmail,
  signInGate,
  type FailureCount,
} from "./login-guard";
import { TURNSTILE_LOGIN_ACTION } from "./turnstile";

/**
 * Server-side password sign-in gate.
 *
 * The browser no longer calls GoTrue directly for password sign-in: it
 * posts to this handler, which checks the failure ledger
 * (`auth_login_attempts`, service-role only, hashed email/IP — no PII,
 * no passwords stored or logged), enforces the adaptive Turnstile
 * challenge, lockout and progressive delay, then performs the password
 * grant against Supabase Auth and returns the session tokens for the
 * browser to adopt with `supabase.auth.setSession`.
 *
 * Honest limits:
 * - This guards Replay's own sign-in path. The publishable key is public,
 *   so a determined attacker can still call GoTrue directly; Supabase's
 *   own auth rate limits are the backstop there. A hard lockout needs a
 *   Supabase Auth hook / captcha enforcement in project settings.
 * - Until TURNSTILE_SECRET_KEY is ferried into Lovable Secrets the
 *   challenge is shown but verification reports unconfigured (same
 *   rollout state as signup); lockout + delay still enforce.
 * - If the ledger table is unreachable the attempt proceeds untracked
 *   (availability over telemetry); credential verdicts never fail open.
 */

type AttemptRow = { success: boolean; created_at: string; ip_hash: string };

type AttemptsTable = {
  select: (cols: string) => {
    eq: (col: string, val: string) => {
      gte: (col: string, val: string) => Promise<{ data: AttemptRow[] | null; error: unknown }>;
    };
  };
  insert: (row: Record<string, unknown>) => Promise<{ error: unknown }>;
  delete: () => { lt: (col: string, val: string) => Promise<{ error: unknown }> };
};

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type PasswordSignInResult =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false; error: string; challengeRequired: boolean }
  | { ok: false; fallback: true };

export async function attemptPasswordSignIn(input: {
  email: string;
  password: string;
  turnstileToken?: string | undefined;
  ip: string;
}): Promise<PasswordSignInResult> {
  const supabaseUrl = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
  const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!supabaseUrl || !publishableKey) return { ok: false, fallback: true };

  const email = normalizeLoginEmail(input.email);
  const [emailHash, ipHash] = await Promise.all([sha256Hex(email), sha256Hex(input.ip)]);
  const now = Date.now();
  const windowStart = new Date(now - LOGIN_WINDOW_MS).toISOString();

  let table: AttemptsTable | null = null;
  const none: FailureCount = { failures: 0, lastFailureAt: null };
  let pair = none;
  let ip = none;
  let emailFailures = 0;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    table = (supabaseAdmin as unknown as { from: (t: string) => AttemptsTable }).from(
      "auth_login_attempts",
    );
    const [byEmail, byIp] = await Promise.all([
      table
        .select("success,created_at,ip_hash")
        .eq("email_hash", emailHash)
        .gte("created_at", windowStart),
      table.select("success,created_at,ip_hash").eq("ip_hash", ipHash).gte("created_at", windowStart),
    ]);
    if (byEmail.error || byIp.error) throw new Error("ledger unavailable");
    // A success clears only failures from the same network.
    const count = (rows: AttemptRow[], clearedBySuccess: boolean): FailureCount => {
      const times = (success: boolean) =>
        rows.filter((r) => r.success === success).map((r) => Date.parse(r.created_at));
      const clearedAt = clearedBySuccess ? Math.max(0, ...times(true)) : 0;
      const failed = times(false).filter((t) => t > clearedAt);
      return { failures: failed.length, lastFailureAt: failed.length ? Math.max(...failed) : null };
    };
    const emailRows = byEmail.data ?? [];
    pair = count(emailRows.filter((r) => r.ip_hash === ipHash), true);
    ip = count(byIp.data ?? [], false);
    emailFailures = count(emailRows, false).failures;
  } catch {
    table = null; // untracked attempt; verdict below still enforced by GoTrue
  }

  const gate = signInGate({ pair, ip, emailFailures, now });
  const failures = Math.max(pair.failures, ip.failures);
  if (!gate.allowed) {
    return { ok: false, error: GENERIC_LOGIN_ERROR, challengeRequired: true };
  }
  if (gate.challengeRequired) {
    const { verifyTurnstileToken } = await import("./turnstile.server");
    const verdict = await verifyTurnstileToken(
      input.turnstileToken,
      process.env,
      fetch,
      TURNSTILE_LOGIN_ACTION,
    );
    if (!verdict.ok) {
      return {
        ok: false,
        error: "Complete the verification below, then sign in.",
        challengeRequired: true,
      };
    }
  }

  let grant: Response;
  try {
    grant = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "content-type": "application/json",
        "x-forwarded-for": input.ip,
      },
      body: JSON.stringify({ email, password: input.password }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return { ok: false, fallback: true };
  }
  const payload = (await grant.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
  };
  const success = grant.ok && Boolean(payload.access_token && payload.refresh_token);

  if (table) {
    try {
      await table.insert({ email_hash: emailHash, ip_hash: ipHash, success });
      // Opportunistic retention: attempt rows are useless after 30 days.
      await table.delete().lt("created_at", new Date(now - 30 * 24 * 3600 * 1000).toISOString());
    } catch {
      // Ledger write failure must not change the auth verdict.
    }
  }

  if (!success) {
    const delay = loginFailureDelayMs(failures + 1);
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
      challengeRequired: failures + 1 >= 2,
    };
  }
  return { ok: true, accessToken: payload.access_token!, refreshToken: payload.refresh_token! };
}
