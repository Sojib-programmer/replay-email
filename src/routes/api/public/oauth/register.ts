import { createFileRoute } from "@tanstack/react-router";

// Dynamic Client Registration (RFC 7591) for MCP clients.
export const Route = createFileRoute("/api/public/oauth/register")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: Record<string, unknown>;
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return Response.json(
            { error: "invalid_client_metadata", error_description: "JSON body required." },
            { status: 400, headers: { "cache-control": "no-store" } },
          );
        }
        const { registerClient } = await import("@/lib/mcp-oauth.server");
        const { sha256Hex } = await import("@/lib/mcp-oauth");
        const ip =
          request.headers.get("cf-connecting-ip") ??
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          "unknown";
        const result = await registerClient(body, await sha256Hex(ip));
        if (!result.ok) {
          return Response.json(
            { error: result.error.error, error_description: result.error.error_description },
            { status: result.error.status, headers: { "cache-control": "no-store" } },
          );
        }
        return Response.json(result.body, {
          status: 201,
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
