import { z } from "zod";

import { sendEmailSchema, type SendEmailInput } from "./email-api";
import { MCP_SCOPES, MCP_TOOL_SCOPES, type McpScope } from "./mcp-oauth";

export type McpEmail = {
  id: string;
  from: string;
  to: string[];
  subject: string;
  status: string;
  created_at: string;
};

export type McpDomain = { name: string; status: string; verified_at: string | null };
export type McpSuppression = { address: string; reason: string; created_at: string };

export type McpDeps = {
  /** Scopes granted to this caller. API-key callers get every scope. */
  scopes?: readonly string[];
  send: (
    input: SendEmailInput,
  ) => Promise<
    { ok: true; id: string; status: string } | { ok: false; status: number; message: string }
  >;
  list: (limit: number) => Promise<McpEmail[]>;
  get: (id: string) => Promise<McpEmail | null>;
  domains?: () => Promise<McpDomain[]>;
  suppressions?: (limit: number) => Promise<McpSuppression[]>;
};

export const MCP_TOOLS = [
  {
    name: "send_email",
    description:
      "Send a transactional email through Replay. The sender domain must be verified in the account. Every send carries a small Powered by Replay footer. Ask the user before emailing real recipients.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string", description: "Sender address on a verified domain" },
        to: {
          description: "Recipient address or list of recipient addresses",
          anyOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
        },
        cc: { type: "array", items: { type: "string" } },
        bcc: { type: "array", items: { type: "string" } },
        reply_to: { type: "string" },
        subject: { type: "string" },
        html: { type: "string" },
        text: { type: "string" },
      },
      required: ["from", "to", "subject"],
    },
    annotations: {
      title: "Send email",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: true,
    },
  },
  {
    name: "list_emails",
    description: "List recent emails sent by this account, newest first.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      },
    },
    annotations: {
      title: "List emails",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "get_email",
    description: "Get one email by id, only if it belongs to this account.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
    },
    annotations: {
      title: "Get email",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "list_domains",
    description:
      "List this account's sending domains and verification status. Send only from a verified domain.",
    inputSchema: { type: "object", properties: {} },
    annotations: {
      title: "List domains",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "list_suppressions",
    description:
      "List suppressed addresses (permanent bounce, complaint or manual) that Replay will refuse to email.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      },
    },
    annotations: {
      title: "List suppressions",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
] as const;

export function toolsForScopes(scopes: readonly string[] | undefined) {
  const granted = new Set(scopes ?? MCP_SCOPES);
  return MCP_TOOLS.filter((tool) => granted.has(MCP_TOOL_SCOPES[tool.name] as McpScope));
}

type JsonRpcId = string | number | null;

const rpcResult = (id: JsonRpcId, result: unknown) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id: JsonRpcId, code: number, message: string) => ({
  jsonrpc: "2.0",
  id,
  error: { code, message },
});
const toolText = (value: unknown, isError = false) => ({
  content: [{ type: "text", text: JSON.stringify(value) }],
  structuredContent: value,
  ...(isError ? { isError: true } : {}),
});

const requestSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number(), z.null()]).optional(),
  method: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional(),
});

/** Pure MCP (JSON-RPC 2.0) handler. Auth and I/O are injected by the route. */
export async function handleMcpRequest(body: unknown, deps: McpDeps): Promise<unknown | null> {
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return rpcError(null, -32600, "Invalid JSON-RPC request");
  const { method, params = {} } = parsed.data;
  const id: JsonRpcId = parsed.data.id ?? null;
  const isNotification = parsed.data.id === undefined;
  // Notifications never execute tools or return a response (JSON-RPC 2.0).
  if (isNotification) return null;

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"].includes(
          String(params["protocolVersion"]),
        )
          ? String(params["protocolVersion"])
          : "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "replay",
          title: "Replay",
          version: "2.0.0",
          icons: [{ src: "https://replay.email/logo.png", mimeType: "image/png" }],
        },
        instructions:
          "Replay transactional email. Check list_domains first and send only from a verified domain. Ask the user before emailing real recipients; send one test to the user's own address first.",
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: toolsForScopes(deps.scopes) });
    case "tools/call": {
      const name = params["name"];
      const args = (params["arguments"] ?? {}) as Record<string, unknown>;
      const requiredScope = typeof name === "string" ? MCP_TOOL_SCOPES[name] : undefined;
      if (requiredScope && deps.scopes && !deps.scopes.includes(requiredScope)) {
        return rpcError(id, -32003, `insufficient_scope: ${requiredScope} is required for ${String(name)}`);
      }
      if (name === "send_email") {
        const input = sendEmailSchema.safeParse(args);
        if (!input.success) {
          const issue = input.error.issues[0];
          return rpcResult(
            id,
            toolText(
              {
                error: issue
                  ? `${issue.path.join(".") || "body"}: ${issue.message}`
                  : "Invalid email",
              },
              true,
            ),
          );
        }
        const result = await deps.send(input.data);
        return rpcResult(
          id,
          result.ok
            ? toolText({ id: result.id, status: result.status })
            : toolText({ error: result.message }, true),
        );
      }
      if (name === "list_emails") {
        const limit = z
          .number()
          .int()
          .min(1)
          .max(100)
          .catch(20)
          .parse(args["limit"] ?? 20);
        return rpcResult(id, toolText({ emails: await deps.list(limit) }));
      }
      if (name === "get_email") {
        const emailId = z.string().uuid().safeParse(args["id"]);
        if (!emailId.success) return rpcResult(id, toolText({ error: "Email not found" }, true));
        const email = await deps.get(emailId.data);
        return rpcResult(
          id,
          email ? toolText(email) : toolText({ error: "Email not found" }, true),
        );
      }
      if (name === "list_domains") {
        return rpcResult(id, toolText({ domains: (await deps.domains?.()) ?? [] }));
      }
      if (name === "list_suppressions") {
        const limit = z.number().int().min(1).max(100).catch(20).parse(args["limit"] ?? 20);
        return rpcResult(id, toolText({ suppressions: (await deps.suppressions?.(limit)) ?? [] }));
      }
      return rpcError(id, -32602, `Unknown tool: ${String(name)}`);
    }
    default:
      if (isNotification) return null;
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}
