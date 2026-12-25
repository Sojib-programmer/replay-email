/**
 * SDK-free Sentry error capture (no @sentry/* dependency, no tracing).
 *
 * Why hand-rolled: Replay is on Sentry's Developer plan (5K errors/month,
 * $0 — see docs/sentry-connect-plan-2026-12-23.md). All we need is error
 * events via the public envelope endpoint; the full SDK would add bundle
 * weight, breadcrumbs/session replay defaults we would only have to disable,
 * and a supply-chain surface. This module sends one scrubbed event per
 * capture and nothing else: no user, no request headers/body/cookies, no
 * breadcrumbs, no arbitrary context — only allowlisted tags.
 *
 * Gating: no DSN (or a malformed one) = complete no-op. Callers pass the DSN
 * from their own env (VITE_SENTRY_DSN in the browser via sentry-client.ts,
 * SENTRY_DSN on the server via sentry.server.ts) so a server value can never
 * be baked into the client bundle by this module.
 *
 * Noise control (quota protection, day one):
 *  - sampleRate (default 1 for errors; env-tunable 0..1)
 *  - identical fingerprint suppressed for 60s (boundary + window.onerror
 *    double-reporting the same throw collapses to one event)
 *  - hard cap of 50 events per rolling hour per process/browser session
 */
import { parseSentryDsn, scrubForSentry, scrubRoute } from "./sentry-scrub";

export type SentryCaptureOptions = {
  dsn?: string | undefined;
  /** 0..1, default 1. Out-of-range/NaN falls back to 1. */
  sampleRate?: number;
  environment?: string | undefined;
  release?: string | undefined;
  /** Allowlisted tags only — arbitrary context is deliberately not accepted. */
  source?: string | undefined;
  route?: string | undefined;
  level?: "error" | "warning" | "info";
  // Injectable for tests; production uses fetch/Math.random/Date.now.
  fetchFn?: typeof fetch;
  random?: () => number;
  now?: () => number;
};

export type SentryCaptureResult =
  "sent" | "disabled" | "sampled-out" | "deduped" | "capped" | "failed";

const DEDUPE_WINDOW_MS = 60_000;
const CAP_WINDOW_MS = 60 * 60_000;
const CAP_MAX_EVENTS = 50;
const MAX_FRAMES = 30;
const SEND_TIMEOUT_MS = 3_000;

// Per-process/session noise state. Bounded: fingerprints pruned on each capture.
const recentFingerprints = new Map<string, number>();
const recentSends: number[] = [];

/** Test hook: reset dedupe/cap state between cases. */
export function resetSentryNoiseState(): void {
  recentFingerprints.clear();
  recentSends.length = 0;
}

export function parseSampleRate(value: string | undefined): number {
  if (value === undefined || value.trim() === "") return 1;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) return 1;
  return parsed;
}

function eventId(random: () => number): string {
  let id = "";
  for (let i = 0; i < 32; i++) id += Math.floor(random() * 16).toString(16);
  return id;
}

type StackFrame = {
  filename: string;
  function?: string;
  lineno?: number;
  colno?: number;
  in_app: boolean;
};

// Parse V8 ("at fn (url:line:col)") and Firefox/Safari ("fn@url:line:col")
// frames. Filenames are scrubbed (query strings carry tokens); no source
// context lines are ever attached.
export function parseStackFrames(stack: string | undefined): StackFrame[] {
  if (!stack) return [];
  const frames: StackFrame[] = [];
  for (const line of stack.split("\n").slice(1)) {
    if (frames.length >= MAX_FRAMES) break;
    const trimmed = line.trim();
    const v8 = /^at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?$/.exec(trimmed);
    const ff = v8 ? null : /^([^@]*)@(.+?):(\d+):(\d+)$/.exec(trimmed);
    const match = v8 ?? ff;
    if (!match) continue;
    const [, fn, file, lineno, colno] = match;
    if (!file || file === "<anonymous>") continue;
    frames.push({
      filename: scrubForSentry(file, 300),
      ...(fn && fn !== "<anonymous>" ? { function: scrubForSentry(fn, 200) } : {}),
      lineno: Number(lineno),
      colno: Number(colno),
      in_app: !file.includes("node_modules"),
    });
  }
  // Sentry expects oldest-first.
  return frames.reverse();
}

function describeThrown(error: unknown): { type: string; value: string; stack?: string } {
  if (error instanceof Error) {
    return {
      type: scrubForSentry(error.name || "Error", 100),
      value: scrubForSentry(error.message || "(no message)"),
      ...(error.stack ? { stack: error.stack } : {}),
    };
  }
  if (typeof error === "string") return { type: "Error", value: scrubForSentry(error) };
  const message = (error as { message?: unknown } | null)?.message;
  if (typeof message === "string" && message.length > 0) {
    return { type: "Error", value: scrubForSentry(message) };
  }
  // Never JSON.stringify arbitrary objects into Sentry — they can carry
  // email bodies/recipients. Type name only.
  return { type: "NonError", value: `Non-Error thrown (${typeof error})` };
}

/** Build the envelope body (pure; exported for tests). */
export function buildSentryEnvelope(
  error: unknown,
  options: SentryCaptureOptions & { id: string; sentAt: Date },
): string {
  const { type, value, stack } = describeThrown(error);
  const route = scrubRoute(options.route);
  const frames = parseStackFrames(stack);
  const event: Record<string, unknown> = {
    event_id: options.id,
    timestamp: options.sentAt.getTime() / 1000,
    platform: "javascript",
    level: options.level ?? "error",
    logger: "replay",
    ...(options.environment ? { environment: scrubForSentry(options.environment, 64) } : {}),
    ...(options.release ? { release: scrubForSentry(options.release, 128) } : {}),
    exception: {
      values: [
        {
          type,
          value,
          ...(frames.length > 0 ? { stacktrace: { frames } } : {}),
        },
      ],
    },
    // Group by type + scrubbed message with digits normalised, so ids in
    // messages don't mint a new issue per occurrence.
    fingerprint: [type, value.replace(/\d+/g, "#").slice(0, 200)],
    tags: {
      ...(options.source ? { source: scrubForSentry(options.source, 64) } : {}),
      ...(route ? { route } : {}),
    },
  };
  const payload = JSON.stringify(event);
  const header = JSON.stringify({
    event_id: options.id,
    sent_at: options.sentAt.toISOString(),
  });
  const itemHeader = JSON.stringify({
    type: "event",
    length: new TextEncoder().encode(payload).length,
  });
  return `${header}\n${itemHeader}\n${payload}\n`;
}

/**
 * Capture one error. Never throws, never blocks the caller on failure:
 * resolves to a result string instead. No DSN = "disabled" and zero I/O.
 */
export async function captureSentryError(
  error: unknown,
  options: SentryCaptureOptions = {},
): Promise<SentryCaptureResult> {
  try {
    const dsn = parseSentryDsn(options.dsn);
    if (!dsn) return "disabled";

    const random = options.random ?? Math.random;
    const sampleRate = options.sampleRate ?? 1;
    if (sampleRate < 1 && random() >= sampleRate) return "sampled-out";

    const now = (options.now ?? Date.now)();
    const { type, value } = describeThrown(error);
    const fingerprint = `${type}:${value.replace(/\d+/g, "#").slice(0, 200)}`;
    for (const [key, at] of recentFingerprints) {
      if (now - at >= DEDUPE_WINDOW_MS) recentFingerprints.delete(key);
    }
    if (recentFingerprints.has(fingerprint)) return "deduped";
    while (recentSends.length > 0 && now - (recentSends[0] ?? 0) >= CAP_WINDOW_MS) {
      recentSends.shift();
    }
    if (recentSends.length >= CAP_MAX_EVENTS) return "capped";
    recentFingerprints.set(fingerprint, now);
    recentSends.push(now);

    const body = buildSentryEnvelope(error, {
      ...options,
      id: eventId(random),
      sentAt: new Date(now),
    });
    const fetchFn = options.fetchFn ?? fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    try {
      const response = await fetchFn(dsn.envelopeUrl, {
        method: "POST",
        headers: {
          "content-type": "application/x-sentry-envelope",
          "x-sentry-auth":
            `Sentry sentry_version=7, sentry_client=replay-light/1.0, ` +
            `sentry_key=${dsn.publicKey}`,
        },
        body,
        // Browser: survive page unload. Ignored where unsupported.
        keepalive: true,
        signal: controller.signal,
      });
      return response.ok ? "sent" : "failed";
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return "failed";
  }
}
