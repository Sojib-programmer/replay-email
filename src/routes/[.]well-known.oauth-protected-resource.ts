import { createFileRoute } from "@tanstack/react-router";

// RFC 9728 root fallback (some clients probe here first).
export const Route = createFileRoute("/.well-known/oauth-protected-resource")({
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
