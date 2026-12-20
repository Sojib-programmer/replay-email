/** Durable webhook log row builder. Pure. No secrets stored; the payload
 * body is stored only on retry rows so due retries survive restarts
 * (21 Dec 2026 hardening) and is null once delivered/dead. */
export type AttemptLog = {
  eventId: string;
  webhookId: string;
  userId: string;
  type: string;
  attempt: number;
  status: number;
  outcome: "delivered" | "retry" | "dead";
  latencyMs?: number;
  nextAttemptAt?: string | null;
  payload?: string;
};
export function deliveryRow(l: AttemptLog) {
  if (l.attempt < 1 || l.attempt > 7) throw new Error("attempt out of range");
  return {
    event_id: l.eventId,
    webhook_id: l.webhookId,
    user_id: l.userId,
    event_type: l.type,
    attempt: l.attempt,
    status_code: l.status,
    outcome: l.outcome,
    latency_ms: l.latencyMs ?? null,
    next_attempt_at: l.outcome === "retry" ? (l.nextAttemptAt ?? null) : null,
    payload: l.outcome === "retry" ? (l.payload ?? null) : null,
  };
}
export function dueRetries<T extends { outcome: string; next_attempt_at: string | null }>(
  rows: T[],
  now = new Date(),
) {
  return rows.filter(
    (r) => r.outcome === "retry" && r.next_attempt_at && new Date(r.next_attempt_at) <= now,
  );
}
export const shouldAutoDisable = (consecutiveDead: number) => consecutiveDead >= 3;
