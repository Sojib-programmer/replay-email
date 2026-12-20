import { createFileRoute } from "@tanstack/react-router";

// RFC 9728 protected resource metadata for the MCP endpoint.
export const Route = createFileRoute("/.well-known/oauth-protected-resource/api/public/mcp")({
  server: {
    handlers: {
      GET: async () => {
        const { protectedResourceMetadata } = await import("@/lib/mcp-oauth");
        return Response.json(protectedResourceMetadata(), {
          headers: {
            "cache-control": "public, max-age=3600",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});
