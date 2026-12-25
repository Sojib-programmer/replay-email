import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Retention purge worker: body/metadata expiry, webhook payload/row
// expiry, mailbox trash purge, expired MCP codes/tokens, and due
// account deletions (docs/legal/DATA_RETENTION_MATRIX.md).
// Cron-authenticated like retry-worker (LOVABLE_CRON_SECRET bearer);
// schedule DAILY. A real purge additionally requires
// REPLAY_RETENTION_ENABLED=true so deploying this route alone never
// deletes anything — enable only after the migration is applied and
// the retention periods are approved. {"dryRun": true} returns counts
// only and is allowed while disabled, for pre-enable verification.
export const Route = createFileRoute("/api/public/retention-worker")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateCronRequest } = await import("@/integrations/supabase/cron-auth");
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;

        let dryRun = false;
        try {
          const body = (await request.json()) as { dryRun?: unknown } | null;
          dryRun = body?.dryRun === true;
        } catch {
          dryRun = false; // empty/non-JSON body = normal scheduled run
        }

        if (!dryRun && process.env["REPLAY_RETENTION_ENABLED"] !== "true") {
          return json(200, {
            ok: true,
            enabled: false,
            skipped: "retention_not_enabled",
            hint: 'Set REPLAY_RETENTION_ENABLED=true after migration + period approval, or POST {"dryRun":true} for counts.',
          });
        }

        const { runRetentionPurge } = await import("@/lib/retention.server");
        const result = await runRetentionPurge({ dryRun });
        return json(result.ok ? 200 : 500, { enabled: true, ...result });
      },
    },
  },
});
