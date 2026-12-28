import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { createWebhookDispatcher } from "./webhook-dispatch";
import { deliveryRow, replayDueRetries, type DueRetry, type RetryStore } from "./webhook-log";

/**
 * Database glue for webhook delivery (hardened 21 Dec 2026).
 * - Always: webhooks.last_delivery_status/last_delivery_at.
 * - One webhook_deliveries row per attempt; retry rows carry the exact
 *   payload so replayDueWebhooks (cron poller) can replay after restart.
 *   Payload is null on delivered/dead rows. No secrets stored.
 * - SSRF guard runs inside the dispatcher on every attempt.
 */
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
    const { error } = await supabaseAdmin.from("webhook_deliveries").insert(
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
    .not("verified_at", "is", null)
    .contains("events", [type]);
  const eventId = await dispatcher.dispatch(hooks ?? [], type, data, userId);
  void maybeReplayDue();
  return eventId;
}

type Hook = { id: string; url: string; secret: string };

const retryStore: RetryStore<Hook> = {
  async listDue(nowIso, limit) {
    const { data } = await supabaseAdmin
      .from("webhook_deliveries")
      .select("id, event_id, webhook_id, user_id, event_type, attempt, payload")
      .eq("outcome", "retry")
      .lte("next_attempt_at", nowIso)
      .not("payload", "is", null)
      .order("next_attempt_at", { ascending: true })
      .limit(limit);
    return (data ?? []).flatMap((r): DueRetry[] =>
      r.payload === null
        ? []
        : [
            {
              id: r.id,
              eventId: r.event_id,
              webhookId: r.webhook_id,
              userId: r.user_id,
              type: r.event_type,
              attempt: r.attempt,
              payload: r.payload,
            },
          ],
    );
  },
  async claim(id, nowIso, untilIso) {
    const { data } = await supabaseAdmin
      .from("webhook_deliveries")
      .update({ next_attempt_at: untilIso })
      .eq("id", id)
      .lte("next_attempt_at", nowIso)
      .select("id");
    return Boolean(data?.length);
  },
  async close(id) {
    const { error } = await supabaseAdmin
      .from("webhook_deliveries")
      .update({ next_attempt_at: null, payload: null })
      .eq("id", id);
    if (error) console.error(`[webhook-replay] close failed: ${error.message}`);
  },
  async hasAttempt(eventId, webhookId, attempt) {
    const { data } = await supabaseAdmin
      .from("webhook_deliveries")
      .select("id")
      .eq("event_id", eventId)
      .eq("webhook_id", webhookId)
      .eq("attempt", attempt)
      .limit(1);
    return Boolean(data?.length);
  },
  async findHook(webhookId) {
    const { data } = await supabaseAdmin
      .from("webhooks")
      .select("id, url, secret")
      .eq("id", webhookId)
      .not("verified_at", "is", null)
      .maybeSingle();
    return data;
  },
};

/**
 * Durable webhook retry poller: replays each due retry row once with its
 * stored payload, then closes the row (see replayDueRetries). Claimed by
 * pushing next_attempt_at forward, so concurrent pollers cannot take the
 * same row. Delivery is at-least-once with a stable event_id, as
 * documented for receivers.
 */
export function replayDueWebhooks(limit = 50): Promise<{ replayed: number }> {
  return replayDueRetries(
    retryStore,
    (hook, row, attempt) =>
      dispatcher.replayAttempt(hook, row.eventId, row.type, row.payload, attempt, row.userId),
    limit,
  );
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
