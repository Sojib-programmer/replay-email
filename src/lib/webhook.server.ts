import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { createWebhookDispatcher } from "./webhook-dispatch";
import { deliveryRow } from "./webhook-log";

/**
 * Database glue for webhook delivery (hardened 21 Dec 2026).
 * - Always: webhooks.last_delivery_status/last_delivery_at.
 * - One webhook_deliveries row per attempt; retry rows carry the exact
 *   payload so replayDueWebhooks (cron poller) can replay after restart.
 *   Payload is null on delivered/dead rows. No secrets stored.
 * - SSRF guard runs inside the dispatcher on every attempt.
 */
type Row = Record<string, unknown>;
const db = supabaseAdmin as unknown as {
  from: (t: string) => {
    insert: (v: Row) => Promise<{ error: { message: string } | null }>;
    select: (c: string) => {
      eq: (c: string, v: string) => {
        lte: (c: string, v: string) => {
          not: (c: string, op: string, v: null) => {
            order: (c: string, o: object) => {
              limit: (n: number) => Promise<{ data: Row[] | null }>;
            };
          };
        };
      };
    };
    update: (v: Row) => {
      eq: (c: string, v: string) => {
        lte: (c: string, v: string) => {
          select: (c: string) => Promise<{ data: { id: string }[] | null }>;
        };
      };
    };
  };
};

const dispatcher = createWebhookDispatcher({
  onAttempt: async (log) => {
    await supabaseAdmin
      .from("webhooks")
      .update({
        last_delivery_status: log.status,
        last_delivery_at: new Date().toISOString(),
      })
      .eq("id", log.webhookId);
    if (!log.userId) return;
    const { error } = await db.from("webhook_deliveries").insert(
      deliveryRow({
        eventId: log.eventId,
        webhookId: log.webhookId,
        userId: log.userId,
        type: log.type,
        attempt: log.attempt,
        status: log.status,
        outcome: log.outcome,
        latencyMs: log.latencyMs,
        nextAttemptAt: log.nextAttemptAt ? new Date(log.nextAttemptAt).toISOString() : null,
        payload: log.payload,
      }),
    );
    // Unique (event_id, webhook_id, attempt): a timer retry and a poller
    // replay of the same attempt log once — duplicate log is expected.
    if (error && !error.message.includes("duplicate"))
      console.error(`[webhook-log] insert failed: ${error.message}`);
  },
});

/**
 * Fires an event to the account's subscribed webhooks. First attempt is
 * awaited; retries back off (1m → 5m → 30m → 2h → 12h → 24h, then dead)
 * in-process and, durably, via the poller. Same event_id throughout.
 */
export async function dispatchWebhooks(
  userId: string,
  type: string,
  data: Record<string, unknown>,
): Promise<string> {
  const { data: hooks } = await supabaseAdmin
    .from("webhooks")
    .select("id, url, secret")
    .eq("user_id", userId)
    .contains("events", [type]);
  const eventId = await dispatcher.dispatch(hooks ?? [], type, data, userId);
  void maybeReplayDue();
  return eventId;
}

/**
 * Durable webhook retry poller: replays due retry rows with their stored
 * payload. Claimed by pushing next_attempt_at forward, so concurrent
 * pollers cannot take the same row. A still-running in-process timer may
 * also fire — delivery is at-least-once with a stable event_id, as
 * documented for receivers.
 */
export async function replayDueWebhooks(limit = 50): Promise<{ replayed: number }> {
  const nowIso = new Date().toISOString();
  const { data: due } = await db
    .from("webhook_deliveries")
    .select("id, event_id, webhook_id, user_id, event_type, attempt, payload")
    .eq("outcome", "retry")
    .lte("next_attempt_at", nowIso)
    .not("payload", "is", null)
    .order("next_attempt_at", { ascending: true })
    .limit(limit);
  let replayed = 0;
  for (const row of due ?? []) {
    const { data: claimed } = await db
      .from("webhook_deliveries")
      .update({ next_attempt_at: new Date(Date.now() + 10 * 60_000).toISOString() })
      .eq("id", String(row["id"]))
      .lte("next_attempt_at", nowIso)
      .select("id");
    if (!claimed?.length) continue;
    const { data: hook } = await supabaseAdmin
      .from("webhooks")
      .select("id, url, secret")
      .eq("id", String(row["webhook_id"]))
      .maybeSingle();
    if (!hook) continue; // endpoint deleted; row ages out with retention
    replayed += 1;
    await dispatcher.replayAttempt(
      hook,
      String(row["event_id"]),
      String(row["event_type"]),
      String(row["payload"]),
      Number(row["attempt"]) + 1,
      String(row["user_id"]),
    );
  }
  return { replayed };
}

/* Opportunistic poller: with no external scheduler guaranteed, normal
 * traffic also drains due retries (throttled to once a minute/process).
 * The cron route /api/public/retry-worker is the reliable path. */
let lastReplayAt = 0;
async function maybeReplayDue(): Promise<void> {
  if (Date.now() - lastReplayAt < 60_000) return;
  lastReplayAt = Date.now();
  try {
    await replayDueWebhooks(20);
  } catch (error) {
    console.error("[webhook-replay] opportunistic poll failed", error);
  }
}
