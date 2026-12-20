import { signWebhook } from "./email-api";
import { assertPublicWebhookUrl, createDohResolver, type HostResolver } from "./ssrf";
import {
  buildWebhookPayload,
  classifyWebhookOutcome,
  newWebhookEventId,
  webhookRetryDelayMs,
  type WebhookOutcome,
} from "./webhook";

/**
 * Webhook delivery engine with backoff retries.
 *
 * First attempts and short retries run in-process; every attempt is also
 * logged to webhook_deliveries with its payload (21 Dec 2026 hardening),
 * so the cron poller (/api/public/webhook-retry) can replay due retries
 * after a restart. In-process timers remain the fast path only.
 *
 * SSRF: every attempt resolves the host (DoH) and refuses non-public
 * addresses before fetching — see ssrf.ts for the residual TOCTOU note.
 */

export type WebhookEndpoint = { id: string; url: string; secret: string };

export type WebhookAttemptLog = {
  eventId: string;
  webhookId: string;
  /** Account owner, for the durable delivery log; "" when unknown. */
  userId: string;
  type: string;
  attempt: number;
  /** HTTP status, 0 = unreachable. */
  status: number;
  outcome: WebhookOutcome;
  latencyMs: number;
  /** Epoch ms of the next attempt when outcome is "retry", else null. */
  nextAttemptAt: number | null;
  /** Exact signed body, stored only so due retries survive restarts. */
  payload: string;
};

export type WebhookDispatcherDeps = {
  fetchFn?: typeof fetch;
  /** Schedules a retry; returns a cancel handle. Defaults to setTimeout (unref'd). */
  schedule?: (fn: () => void, delayMs: number) => unknown;
  now?: () => number;
  /** Called after every attempt (status/latency only — never the body). */
  onAttempt?: (log: WebhookAttemptLog) => void | Promise<void>;
  /** Hard cap on pending retries; beyond it new retries are dropped to dead. */
  maxPending?: number;
  /** DNS resolver for the SSRF guard; defaults to DoH A/AAAA. */
  resolveHost?: HostResolver;
};

const DEFAULT_MAX_PENDING = 1000;
const ATTEMPT_TIMEOUT_MS = 5000;

export function createWebhookDispatcher(deps: WebhookDispatcherDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const resolveHost = deps.resolveHost ?? createDohResolver(fetchFn);
  const now = deps.now ?? Date.now;
  const maxPending = deps.maxPending ?? DEFAULT_MAX_PENDING;
  const schedule =
    deps.schedule ??
    ((fn: () => void, delayMs: number) => {
      const timer = setTimeout(fn, delayMs);
      // Retries must never keep the process alive on their own.
      (timer as { unref?: () => void }).unref?.();
      return timer;
    });

  let pending = 0;

  async function attempt(
    hook: WebhookEndpoint,
    eventId: string,
    type: string,
    body: string,
    attemptNumber: number,
    userId = "",
  ): Promise<WebhookOutcome> {
    const startedAt = now();
    let status = 0; // 0 = endpoint unreachable
    let blocked = false;
    try {
      // SSRF guard first, on every attempt (DNS can change between retries).
      await assertPublicWebhookUrl(hook.url, resolveHost);
    } catch (error) {
      blocked = true;
      console.error(`Webhook ${hook.id} blocked by SSRF guard`, error);
    }
    try {
      if (blocked) throw new Error("blocked");
      const timestamp = Math.floor(now() / 1000);
      const response = await fetchFn(hook.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "replay-event-id": eventId,
          "replay-attempt": String(attemptNumber),
          "replay-timestamp": String(timestamp),
          "replay-signature": await signWebhook(hook.secret, timestamp, body),
        },
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      status = response.status;
    } catch (error) {
      console.error(`Webhook ${hook.id} attempt ${attemptNumber} failed`, error);
    }

    // SSRF-blocked is dead, never retried: the target must not be probed again.
    let outcome = blocked ? ("dead" as const) : classifyWebhookOutcome(status, attemptNumber);
    let nextAttemptAt: number | null = null;
    if (outcome === "retry") {
      const delay = webhookRetryDelayMs(attemptNumber);
      if (delay === null || pending >= maxPending) {
        // Queue full (or schedule exhausted): drop to dead, never grow unbounded.
        outcome = "dead";
      } else {
        nextAttemptAt = now() + delay;
        pending += 1;
        schedule(() => {
          pending -= 1;
          void attempt(hook, eventId, type, body, attemptNumber + 1, userId);
        }, delay);
      }
    }

    try {
      await deps.onAttempt?.({
        eventId,
        webhookId: hook.id,
        userId,
        type,
        attempt: attemptNumber,
        status,
        outcome,
        latencyMs: now() - startedAt,
        nextAttemptAt,
        payload: body,
      });
    } catch (error) {
      console.error(`Webhook ${hook.id} attempt log failed`, error);
    }
    return outcome;
  }

  return {
    /**
     * Sends one event to every endpoint. Resolves after the first attempts
     * settle; retries continue in the background. Returns the event_id so
     * callers can correlate logs. One event_id per occurrence, shared by
     * all endpoints and all retries.
     */
    async dispatch(
      hooks: readonly WebhookEndpoint[],
      type: string,
      data: Record<string, unknown>,
      userId = "",
    ): Promise<string> {
      const eventId = newWebhookEventId();
      if (!hooks.length) return eventId;
      const { body } = buildWebhookPayload(eventId, type, data, new Date(now()));
      await Promise.allSettled(hooks.map((hook) => attempt(hook, eventId, type, body, 1, userId)));
      return eventId;
    },
    /** One replayed attempt with the stored body/event_id (cron poller). */
    replayAttempt: (
      hook: WebhookEndpoint,
      eventId: string,
      type: string,
      body: string,
      attemptNumber: number,
      userId = "",
    ) => attempt(hook, eventId, type, body, attemptNumber, userId),
    /** Pending retry count (observability/tests). */
    pendingCount: () => pending,
  };
}

export type WebhookDispatcher = ReturnType<typeof createWebhookDispatcher>;
