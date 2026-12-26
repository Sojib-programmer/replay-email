import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Password sign-in through the login guard (lockout, adaptive Turnstile,
 * progressive delay). No auth middleware by design — the caller is
 * signing in. The password is forwarded to Supabase Auth over HTTPS and
 * never stored or logged. See login-guard.server.ts for honest limits.
 */
export const attemptPasswordSignIn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        email: z.string().email().max(320),
        password: z.string().min(1).max(256),
        turnstileToken: z.string().max(4096).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const headers = getRequest().headers;
    const ip =
      headers.get("cf-connecting-ip") ??
      headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    const { attemptPasswordSignIn: attempt } = await import("./login-guard.server");
    return attempt({
      email: data.email,
      password: data.password,
      turnstileToken: data.turnstileToken,
      ip,
    });
  });
