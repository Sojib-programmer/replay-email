import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { createWebhookDispatcher } from "./webhook-dispatch";

/**
 * Database glue for webhook delivery. Attempt outcomes update the existing
 * webhooks.last_delivery_status/last_delivery_at columns; the per-attempt
 * log table is proposed in docs/webhook-deliveries-migration.sql and plugs
 * into onAttempt when applied (status/latency only, never bodies/secrets).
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
  return dispatcher.dispatch(hooks ?? [], type, data);
}
