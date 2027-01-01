import { createFileRoute } from "@tanstack/react-router";

// Universal remote MCP server (Streamable HTTP, stateless JSON responses).
// Auth: OAuth 2.1 scoped token (ChatGPT/Claude/Gemini/Grok) or legacy
// Replay API key (full scopes). Same tenant rules either way.
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, GET, HEAD, DELETE, OPTIONS",
  "access-control-allow-headers":
    "authorization, content-type, mcp-protocol-version, mcp-session-id, last-event-id, x-replay-s2s-key-id, x-replay-s2s-timestamp, x-replay-s2s-nonce, x-replay-s2s-signature",
  "access-control-expose-headers": "www-authenticate, mcp-protocol-version, mcp-session-id",
};

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...CORS, ...extra } });

async function callerFor(request: Request, bodyText = "") {
  const [{ authenticateApiKey }, { authenticateMcpOAuth }, { MCP_SCOPES }, { authenticateS2s }] =
    await Promise.all([
      import("@/lib/email-api.server"),
      import("@/lib/mcp-oauth.server"),
      import("@/lib/mcp-oauth"),
      import("@/lib/s2s-auth.server"),
    ]);
  const s2s = await authenticateS2s(request, bodyText);
  if (s2s) return s2s;
  const oauth = await authenticateMcpOAuth(request);
  if (oauth) return oauth;
  const key = await authenticateApiKey(request);
  return key ? { ...key, scopes: [...MCP_SCOPES] as string[] } : null;
}

async function unauthorized() {
  const { wwwAuthenticate } = await import("@/lib/mcp-oauth");
  return json(
    401,
    {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32001, message: "Missing or invalid access token or API key" },
    },
    { "www-authenticate": wwwAuthenticate() },
  );
}

export const Route = createFileRoute("/api/public/mcp")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      HEAD: async ({ request }) => {
        const caller = await callerFor(request);
        if (!caller) {
          const { wwwAuthenticate } = await import("@/lib/mcp-oauth");
          return new Response(null, {
            status: 401,
            headers: { ...CORS, "www-authenticate": wwwAuthenticate() },
          });
        }
        return new Response(null, { status: 405, headers: { ...CORS, allow: "POST, OPTIONS" } });
      },
      GET: async ({ request }) => {
        const caller = await callerFor(request);
        if (!caller) return unauthorized();
        // Stateless server: no server-initiated SSE stream.
        return json(
          405,
          { jsonrpc: "2.0", id: null, error: { code: -32000, message: "Method not allowed: use POST" } },
          { allow: "POST, OPTIONS" },
        );
      },
      DELETE: async () =>
        json(
          405,
          { jsonrpc: "2.0", id: null, error: { code: -32000, message: "No session to delete (stateless)" } },
          { allow: "POST, OPTIONS" },
        ),
      POST: async ({ request }) => {
        const bodyText = await request.text();
        const caller = await callerFor(request, bodyText);
        if (!caller) return unauthorized();

        let payload: unknown;
        try {
          payload = JSON.parse(bodyText);
        } catch {
          return json(400, {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32700, message: "Parse error" },
          });
        }

        const [{ acceptEmail, listEmails, getEmail, listDomains, listSuppressions }, { handleMcpRequest }] =
          await Promise.all([import("@/lib/email-api.server"), import("@/lib/mcp")]);
        const response = await handleMcpRequest(payload, {
          scopes: caller.scopes,
          send: (input) => acceptEmail(caller, input),
          list: (limit) => listEmails(caller, limit),
          get: (id) => getEmail(caller, id),
          domains: () => listDomains(caller),
          suppressions: (limit) => listSuppressions(caller, limit),
        });
        if (response === null) return new Response(null, { status: 202, headers: CORS });
        return json(200, response);
      },
    },
  },
});
