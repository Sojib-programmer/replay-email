import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Inbound mail relay intake. SES receiving -> S3 -> SNS/Lambda relay
// POSTs parsed JSON here with x-replay-inbound-secret matching
// REPLAY_INBOUND_SECRET. NOT live until SES receipt rule + MX exist.
export const Route = createFileRoute("/api/public/ses-inbound")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { inboundMailSchema, isValidInboundSecret } = await import("@/lib/mailbox");
        if (
          !isValidInboundSecret(
            request.headers.get("x-replay-inbound-secret"),
            process.env["REPLAY_INBOUND_SECRET"],
          )
        )
          return json(401, { error: "Invalid inbound secret" });
        let body: unknown;
        try {
          body = JSON.parse(await request.text());
        } catch {
          return json(400, { error: "Invalid JSON" });
        }
        const parsed = inboundMailSchema.safeParse(body);
        if (!parsed.success) return json(400, { error: "Invalid inbound mail" });
        const { ingestInbound } = await import("@/lib/mailbox.server");
        const result = await ingestInbound(parsed.data);
        return json(result.status, result);
      },
    },
  },
});
