import { createFileRoute } from "@tanstack/react-router";

// OAuth 2.1 token endpoint: authorization_code (+PKCE) and refresh_token.
export const Route = createFileRoute("/api/public/oauth/token")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const params: Record<string, string> = {};
        const type = request.headers.get("content-type") ?? "";
        try {
          if (type.includes("application/json")) {
            const body = (await request.json()) as Record<string, unknown>;
            for (const [k, v] of Object.entries(body)) {
              if (typeof v === "string") params[k] = v;
            }
          } else {
            const form = await request.formData();
            for (const [k, v] of form.entries()) {
              if (typeof v === "string") params[k] = v;
            }
          }
        } catch {
          return Response.json(
            { error: "invalid_request", error_description: "Could not parse token request." },
            { status: 400, headers: { "cache-control": "no-store" } },
          );
        }
        const { exchangeToken } = await import("@/lib/mcp-oauth.server");
        const result = await exchangeToken(params, request.headers.get("authorization"));
        if (!result.ok) {
          return Response.json(
            { error: result.error.error, error_description: result.error.error_description },
            { status: result.error.status, headers: { "cache-control": "no-store" } },
          );
        }
        return Response.json(result.body, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
