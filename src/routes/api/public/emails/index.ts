import { createFileRoute } from "@tanstack/react-router";

import { idempotencyKeySchema, sendEmailSchema } from "@/lib/email-api";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Public send endpoint: the caller is verified by its API key before anything is read or written.
export const Route = createFileRoute("/api/public/emails/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { authenticateApiKey, listEmails } = await import("@/lib/email-api.server");
        const caller = await authenticateApiKey(request);
        if (!caller)
          return json(401, { name: "unauthorized", message: "Missing or invalid API key" });
        const limit = Number(new URL(request.url).searchParams.get("limit") ?? 20);
        const emails = await listEmails(caller, Number.isFinite(limit) ? limit : 20);
        return json(200, { emails });
      },
      POST: async ({ request }) => {
        const { authenticateApiKey, acceptEmail } = await import("@/lib/email-api.server");
        const caller = await authenticateApiKey(request);
        if (!caller)
          return json(401, { name: "unauthorized", message: "Missing or invalid API key" });

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return json(400, { name: "invalid_json", message: "Request body must be JSON" });
        }

        const parsed = sendEmailSchema.safeParse(payload);
        if (!parsed.success) {
          const issue = parsed.error.issues[0];
          return json(422, {
            name: "validation_error",
            message: issue
              ? `${issue.path.join(".") || "body"}: ${issue.message}`
              : "Invalid request",
          });
        }

        const rawKey = request.headers.get("idempotency-key");
        const idempotencyKey = rawKey ? idempotencyKeySchema.safeParse(rawKey) : null;
        if (idempotencyKey && !idempotencyKey.success)
          return json(422, { name: "validation_error", message: "Invalid Idempotency-Key header" });

        const result = await acceptEmail(caller, parsed.data, {
          idempotencyKey: idempotencyKey?.data,
        });
        if (!result.ok)
          return json(result.status, {
            name:
              result.name ??
              (result.status === 403
                ? "domain_not_verified"
                : result.status === 429
                  ? "trial_limit_reached"
                  : "internal_error"),
            message: result.message,
          });
        return json(200, {
          id: result.id,
          status: result.status,
          ...(result.deduplicated ? { deduplicated: true } : {}),
        });
      },
    },
  },
});
