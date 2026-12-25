/**
 * Browser side of SDK-free Sentry capture. Reads only VITE_-prefixed env
 * (public by design — a DSN ships in the bundle; it is not a secret).
 * No VITE_SENTRY_DSN = every function here is a no-op and no listeners
 * are installed. See sentry.ts for scrubbing/noise rules.
 */
import { captureSentryError, parseSampleRate, type SentryCaptureResult } from "./sentry";
import { sentryEnabled } from "./sentry-scrub";

function clientDsn(): string | undefined {
  return import.meta.env["VITE_SENTRY_DSN"] as string | undefined;
}

export function captureClientError(
  error: unknown,
  context: { source?: string; route?: string } = {},
): Promise<SentryCaptureResult> {
  return captureSentryError(error, {
    dsn: clientDsn(),
    sampleRate: parseSampleRate(import.meta.env["VITE_SENTRY_SAMPLE_RATE"] as string | undefined),
    environment:
      (import.meta.env["VITE_SENTRY_ENVIRONMENT"] as string | undefined) || import.meta.env.MODE,
    release: import.meta.env["VITE_SENTRY_RELEASE"] as string | undefined,
    source: context.source,
    route: context.route ?? (typeof window !== "undefined" ? window.location.pathname : undefined),
  });
}

let installed = false;

/** Install window error/unhandledrejection capture once. No-op without DSN. */
export function initSentryClient(): void {
  if (installed || typeof window === "undefined") return;
  if (!sentryEnabled(clientDsn())) return;
  installed = true;
  window.addEventListener("error", (event) => {
    void captureClientError(event.error ?? new Error(event.message), { source: "window.onerror" });
  });
  window.addEventListener("unhandledrejection", (event) => {
    void captureClientError(event.reason, { source: "unhandledrejection" });
  });
}
