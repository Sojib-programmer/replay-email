import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Inbound mail relay intake. Relays (Cloudflare Email Worker for
// zones we run, SES -> S3 -> Lambda for customer domains) POST parsed
// JSON here, Ed25519-signed or with the legacy shared secret.
// Receiving is enabled per domain; unknown domains store nothing.
export const Route = createFileRoute("/api/public/ses-inbound")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { inboundMailSchema, isValidInboundSecret } = await import("@/lib/mailbox");
        const { verifyInboundSignature, INBOUND_MAX_BODY_BYTES } =
          await import("@/lib/inbound-auth.server");
        const declared = Number(request.headers.get("content-length") ?? 0);
        if (declared > INBOUND_MAX_BODY_BYTES)
          return json(413, { error: "Inbound mail too large" });
        const raw = await request.text();
        if (raw.length > INBOUND_MAX_BODY_BYTES)
          return json(413, { error: "Inbound mail too large" });
        const signed = await verifyInboundSignature(
          raw,
          request.headers.get("x-replay-inbound-timestamp"),
          request.headers.get("x-replay-inbound-signature"),
        );
        const secretOk = isValidInboundSecret(
          request.headers.get("x-replay-inbound-secret"),
          process.env["REPLAY_INBOUND_SECRET"],
        );
        if (!signed && !secretOk) return json(401, { error: "Invalid inbound signature" });
        let body: unknown;
        try {
          body = JSON.parse(raw);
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
