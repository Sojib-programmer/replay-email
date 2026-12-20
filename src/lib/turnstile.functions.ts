import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Pre-auth signup gate: verifies a Turnstile token server-side before the
 * browser calls supabase.auth.signUp. No auth middleware by design (the
 * caller has no account yet); tokens are single-use and short-lived, and
 * the secret never leaves the server. Returns only the verdict — never
 * error codes or configuration detail — to the browser.
 */
export const verifySignupTurnstile = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().max(4096).optional() }).parse(d ?? {}))
  .handler(async ({ data }) => {
    const { verifyTurnstileToken } = await import("./turnstile.server");
    const result = await verifyTurnstileToken(data.token);
    return { ok: result.ok };
  });
