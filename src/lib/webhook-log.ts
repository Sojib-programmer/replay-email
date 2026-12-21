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

/** A stored retry row, as the durable poller reads it. */
export type DueRetry = {
  id: string;
  eventId: string;
  webhookId: string;
  userId: string;
  type: string;
  attempt: number;
  payload: string;
};
export type RetryStore<Hook> = {
  listDue: (nowIso: string, limit: number) => Promise<DueRetry[]>;
  /** Takes the row for this poller; false when another poller already has it. */
  claim: (id: string, nowIso: string, untilIso: string) => Promise<boolean>;
  /** Ends a retry row for good: clears its payload and due time. */
  close: (id: string) => Promise<void>;
  /** Whether an attempt of this event to this endpoint is already logged. */
  hasAttempt: (eventId: string, webhookId: string, attempt: number) => Promise<boolean>;
  findHook: (webhookId: string) => Promise<Hook | null>;
};
const CLAIM_MS = 10 * 60_000;
/**
 * Replays due retry rows, each at most once: a row is closed as soon as its
 * next attempt is on record (sent here, or already sent by an in-process
 * timer), so it can never come due again. A row stays open only when the
 * replay left no record, and is then retried after the claim window.
 */
export async function replayDueRetries<Hook>(
  store: RetryStore<Hook>,
  replay: (hook: Hook, row: DueRetry, attempt: number) => Promise<unknown>,
  limit: number,
  now: () => number = Date.now,
): Promise<{ replayed: number }> {
  const nowIso = new Date(now()).toISOString();
  let replayed = 0;
  for (const row of await store.listDue(nowIso, limit)) {
    const untilIso = new Date(now() + CLAIM_MS).toISOString();
    if (!(await store.claim(row.id, nowIso, untilIso))) continue;
    const next = row.attempt + 1;
    // The in-process timer already made this attempt: nothing left to send.
    if (await store.hasAttempt(row.eventId, row.webhookId, next)) {
      await store.close(row.id);
      continue;
    }
    const hook = await store.findHook(row.webhookId);
    if (!hook) {
      await store.close(row.id); // endpoint deleted
      continue;
    }
    replayed += 1;
    await replay(hook, row, next);
    if (await store.hasAttempt(row.eventId, row.webhookId, next)) await store.close(row.id);
  }
  return { replayed };
}
