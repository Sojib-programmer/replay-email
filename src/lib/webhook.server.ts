import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { createWebhookDispatcher } from "./webhook-dispatch";
import { deliveryRow } from "./webhook-log";

/**
 * Database glue for webhook delivery.
 * - Always: webhooks.last_delivery_status/last_delivery_at (existing columns).
 * - Best-effort: one webhook_deliveries row per attempt (docs/
 *   webhook-deliveries-migration.sql). Until that table is applied via
 *   Lovable the insert fails and is logged once per attempt — delivery and
 *   in-process retries are unaffected. Status/latency only, never bodies
 *   or secrets. Poller/replay after restart still needs the table plus a
 *   payload decision (bodies are not stored by design).
 */
const db = supabaseAdmin as unknown as {
  from: (t: string) => {
    insert: (v: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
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
      }),
    );
    if (error) console.error(`[webhook-log] insert failed: ${error.message}`);
  },
});

/**
 * Fires an event to the account's subscribed webhooks. First attempt is
 * awaited (existing behaviour); retries back off in-process
 * (1m → 5m → 30m → 2h → 12h → 24h, then dead). Every attempt carries the
 * same event_id in the body and the replay-event-id header.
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
  return dispatcher.dispatch(hooks ?? [], type, data, userId);
}
