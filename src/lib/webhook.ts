/**
 * Pure webhook delivery rules: event identity, retry schedule, outcome
 * classification. No I/O here — the engine is webhook-dispatch.ts and the
 * database glue is webhook.server.ts. Rules follow docs/automation-rules.md §4.
 */

/**
 * Delay before each retry, in ms. Attempt 1 is immediate; retries land at
 * +1m, +5m, +30m, +2h, +12h, +24h after the previous attempt, then dead.
 * Total attempts = 1 + WEBHOOK_RETRY_DELAYS_MS.length = 7.
 */
export const WEBHOOK_RETRY_DELAYS_MS = [
  60_000, // 1m
  5 * 60_000, // 5m
  30 * 60_000, // 30m
  2 * 60 * 60_000, // 2h
  12 * 60 * 60_000, // 12h
  24 * 60 * 60_000, // 24h
] as const;

export const WEBHOOK_MAX_ATTEMPTS = WEBHOOK_RETRY_DELAYS_MS.length + 1;

/** Delay before attempt `attempt + 1`, or null when no retry remains. Attempt is 1-based. */
export function webhookRetryDelayMs(attempt: number): number | null {
  return WEBHOOK_RETRY_DELAYS_MS[attempt - 1] ?? null;
}

export type WebhookOutcome = "delivered" | "retry" | "dead";

/**
 * Classifies one delivery attempt. `status` is the HTTP status, or 0 when
 * the endpoint was unreachable (DNS, connection, timeout).
 * Retry only on 5xx, 408, 429 and unreachable; other 4xx and 3xx
 * (redirects are not followed, SSRF guard) are dead immediately.
 */
export function classifyWebhookOutcome(status: number, attempt: number): WebhookOutcome {
  if (status >= 200 && status < 300) return "delivered";
  const retryable = status === 0 || status === 408 || status === 429 || status >= 500;
  if (!retryable) return "dead";
  return webhookRetryDelayMs(attempt) === null ? "dead" : "retry";
}

/** Unique id for one event occurrence; identical across every retry of it. */
export function newWebhookEventId(): string {
  return crypto.randomUUID();
}

export type WebhookPayload = {
  event_id: string;
  type: string;
  created_at: string;
  data: Record<string, unknown>;
};

/**
 * Builds the exact body sent on every attempt. Receivers deduplicate on
 * `event_id`; the signature timestamp changes per attempt, the body never does.
 */
export function buildWebhookPayload(
  eventId: string,
  type: string,
  data: Record<string, unknown>,
  createdAt: Date = new Date(),
): { payload: WebhookPayload; body: string } {
  const payload: WebhookPayload = {
    event_id: eventId,
    type,
    created_at: createdAt.toISOString(),
    data,
  };
  return { payload, body: JSON.stringify(payload) };
}
