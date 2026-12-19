import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Amazon SNS intake for SES bounce/complaint/delivery notifications.
// Every message is signature-verified against the AWS signing certificate
// before anything is trusted; unsigned/forged posts get 401.
export const Route = createFileRoute("/api/public/ses-events")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { isAllowedSnsTopic, isSnsUrl, parseSesEvent, verifySnsSignature } =
          await import("@/lib/ses.server");

        let message: Parameters<typeof verifySnsSignature>[0];
        try {
          message = JSON.parse(await request.text());
        } catch {
          return json(400, { error: "Invalid JSON" });
        }

        if (!isAllowedSnsTopic(message.TopicArn)) {
          return json(401, { error: "SNS topic not allowed" });
        }

        if (!(await verifySnsSignature(message))) {
          return json(401, { error: "Invalid SNS signature" });
        }

        if (message.Type === "SubscriptionConfirmation") {
          if (!isSnsUrl(message.SubscribeURL)) return json(400, { error: "Invalid SubscribeURL" });
          const confirm = await fetch(message.SubscribeURL!, {
            signal: AbortSignal.timeout(8000),
          }).catch(() => null);
          if (!confirm?.ok) return json(502, { error: "Subscription confirmation failed" });
          return json(200, { ok: true, confirmed: true });
        }

        if (message.Type === "UnsubscribeConfirmation") {
          return json(200, { ok: true });
        }

        const event = parseSesEvent(message);
        if (!event) return json(200, { ok: true, ignored: true });

        const { applySesEvent } = await import("@/lib/email-api.server");
        const result = await applySesEvent(event);
        return json(200, { ok: true, ...result });
      },
    },
  },
});
