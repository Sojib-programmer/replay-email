import { createFileRoute } from "@tanstack/react-router";

// OAuth 2.1 token endpoint: authorization_code (+PKCE) and refresh_token.
// Always JSON — never HTML — whatever Accept the client sends.
const jsonError = (error: string, error_description: string, status: number) =>
  Response.json(
    { error, error_description },
    { status, headers: { "cache-control": "no-store" } },
  );

export const Route = createFileRoute("/api/public/oauth/token")({
  server: {
    handlers: {
      GET: async () =>
        jsonError("invalid_request", "Use POST with grant_type authorization_code or refresh_token.", 405),
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "access-control-allow-origin": "*",
            "access-control-allow-methods": "POST, OPTIONS",
            "access-control-allow-headers": "authorization, content-type",
          },
        }),
      POST: async ({ request }) => {
        const params: Record<string, string> = {};
        const type = request.headers.get("content-type") ?? "";
        try {
          if (type.includes("application/json")) {
            const body = (await request.json()) as Record<string, unknown>;
            for (const [k, v] of Object.entries(body)) {
              if (typeof v === "string") params[k] = v;
            }
          } else if (type.includes("application/x-www-form-urlencoded")) {
            const text = await request.text();
            for (const [k, v] of new URLSearchParams(text)) params[k] = v;
          } else {
            const form = await request.formData();
            for (const [k, v] of form.entries()) {
              if (typeof v === "string") params[k] = v;
            }
          }
        } catch {
          return jsonError("invalid_request", "Could not parse token request.", 400);
        }
        try {
          const { exchangeToken } = await import("@/lib/mcp-oauth.server");
          const result = await exchangeToken(params, request.headers.get("authorization"));
          if (!result.ok) {
            return jsonError(result.error.error, result.error.error_description, result.error.status);
          }
          return Response.json(result.body, { headers: { "cache-control": "no-store" } });
        } catch (error) {
          console.error(error);
          return jsonError("server_error", "Token exchange failed. Try again.", 500);
        }
      },
    },
  },
});
