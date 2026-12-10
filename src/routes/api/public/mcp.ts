import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// MCP server (JSON-RPC 2.0 over HTTP). Same API-key auth and same powers as the
// public email API: send_email, list_emails, get_email — nothing more.
export const Route = createFileRoute("/api/public/mcp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateApiKey, acceptEmail, listEmails, getEmail } =
          await import("@/lib/email-api.server");
        const caller = await authenticateApiKey(request);
        if (!caller)
          return json(401, {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32001, message: "Missing or invalid API key" },
          });

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return json(400, {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32700, message: "Parse error" },
          });
        }

        const { handleMcpRequest } = await import("@/lib/mcp");
        const response = await handleMcpRequest(payload, {
          send: (input) => acceptEmail(caller, input),
          list: (limit) => listEmails(caller, limit),
          get: (id) => getEmail(caller, id),
        });
        if (response === null) return new Response(null, { status: 202 });
        return json(200, response);
      },
    },
  },
});
