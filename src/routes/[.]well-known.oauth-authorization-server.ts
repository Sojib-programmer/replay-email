import { createFileRoute } from "@tanstack/react-router";

// RFC 8414 authorization server metadata for remote MCP clients.
export const Route = createFileRoute("/.well-known/oauth-authorization-server")({
  server: {
    handlers: {
      GET: async () => {
        const { authorizationServerMetadata } = await import("@/lib/mcp-oauth");
        return Response.json(authorizationServerMetadata(), {
          headers: {
            "cache-control": "public, max-age=3600",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});
