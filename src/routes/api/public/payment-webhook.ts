import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Verified-payment intake for Whop / Contra / EPS relays.
// Header x-replay-payment-secret must match REPLAY_PAYMENT_WEBHOOK_SECRET.
// Activation only on exact plan/rail/amount/currency match; duplicates no-op.
// A refunded or disputed event takes back the credits or plan it bought.
export const Route = createFileRoute("/api/public/payment-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { isValidWebhookSecret, paymentWebhookSchema } = await import("@/lib/payment");
        if (
          !isValidWebhookSecret(
            request.headers.get("x-replay-payment-secret"),
            process.env["REPLAY_PAYMENT_WEBHOOK_SECRET"],
          )
        )
          return json(401, { error: "Invalid payment webhook secret" });
        let body: unknown;
        try {
          body = JSON.parse(await request.text());
        } catch {
          return json(400, { error: "Invalid JSON" });
        }
        const parsed = paymentWebhookSchema.safeParse(body);
        if (!parsed.success) return json(400, { error: "Invalid payment event" });
        const { applyPaymentWebhook } = await import("@/lib/payment.server");
        const result = await applyPaymentWebhook(parsed.data);
        return json(result.status, result);
      },
    },
  },
});
