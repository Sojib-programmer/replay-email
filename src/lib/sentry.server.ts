/**
 * Server side of SDK-free Sentry capture. Reads SENTRY_DSN from the runtime
 * env object when the host passes one (Cloudflare/Lovable bindings), else
 * process.env. No DSN = no-op. The DSN is a public identifier, but it is
 * still only read here and via VITE_SENTRY_DSN in the browser — never put
 * the Sentry service-account token in app env. See sentry.ts for rules.
 */
import { captureSentryError, parseSampleRate, type SentryCaptureResult } from "./sentry";

type SentryEnv = Record<string, string | undefined>;

function pick(env: unknown, key: string): string | undefined {
  const fromBindings = (env as SentryEnv | null | undefined)?.[key];
  if (typeof fromBindings === "string" && fromBindings.length > 0) return fromBindings;
  return typeof process !== "undefined" ? process.env[key] : undefined;
}

export function captureServerError(
  error: unknown,
  context: { source?: string; route?: string; env?: unknown } = {},
): Promise<SentryCaptureResult> {
  return captureSentryError(error, {
    dsn: pick(context.env, "SENTRY_DSN"),
    sampleRate: parseSampleRate(pick(context.env, "SENTRY_SAMPLE_RATE")),
    environment: pick(context.env, "SENTRY_ENVIRONMENT") ?? "production",
    release: pick(context.env, "SENTRY_RELEASE"),
    source: context.source ?? "server",
    route: context.route,
  });
}
