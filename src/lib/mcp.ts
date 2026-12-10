import { z } from "zod";

import { sendEmailSchema, type SendEmailInput } from "./email-api";

export type McpEmail = {
  id: string;
  from: string;
  to: string[];
  subject: string;
  status: string;
  created_at: string;
};

export type McpDeps = {
  send: (
    input: SendEmailInput,
  ) => Promise<
    { ok: true; id: string; status: string } | { ok: false; status: number; message: string }
  >;
  list: (limit: number) => Promise<McpEmail[]>;
  get: (id: string) => Promise<McpEmail | null>;
};

export const MCP_TOOLS = [
  {
    name: "send_email",
    description:
      "Send a transactional email through Replay. The sender domain must be verified in the account.",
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
  },
  {
    name: "get_email",
    description: "Get one email by id, only if it belongs to this account.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
    },
  },
] as const;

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

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion:
          typeof params["protocolVersion"] === "string" ? params["protocolVersion"] : "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "replay", version: "1.01.0" },
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: MCP_TOOLS });
    case "tools/call": {
      const name = params["name"];
      const args = (params["arguments"] ?? {}) as Record<string, unknown>;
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
      return rpcError(id, -32602, `Unknown tool: ${String(name)}`);
    }
    default:
      if (isNotification) return null;
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}
