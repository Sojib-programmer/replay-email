import { createFileRoute } from "@tanstack/react-router";

// Token revocation (RFC 7009). Always 200; leaks nothing.
export const Route = createFileRoute("/api/public/oauth/revoke")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const params: Record<string, string> = {};
        try {
          const type = request.headers.get("content-type") ?? "";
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
          /* still 200 */
        }
        const { revokeToken } = await import("@/lib/mcp-oauth.server");
        await revokeToken(params, request.headers.get("authorization"));
        return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
      },
    },
  },
});
