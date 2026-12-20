import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Durable retry worker (21 Dec 2026 hardening): replays due webhook
// retries and due queued/failed email deliveries. Cron-authenticated
// (LOVABLE_CRON_SECRET bearer). Schedule every 5 minutes; opportunistic
// polling on normal traffic is only a fallback.
export const Route = createFileRoute("/api/public/retry-worker")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateCronRequest } =
          await import("@/integrations/supabase/cron-auth");
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const [{ replayDueWebhooks }, { retryDueDeliveries }] = await Promise.all([
          import("@/lib/webhook.server"),
          import("@/lib/email-api.server"),
        ]);
        const [webhooks, deliveries] = await Promise.all([
          replayDueWebhooks(50),
          retryDueDeliveries(20),
        ]);
        return json(200, { ok: true, webhooks, deliveries });
      },
    },
  },
});
