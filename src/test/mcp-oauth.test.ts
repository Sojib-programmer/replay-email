import { describe, expect, it, vi } from "vitest";

import { handleMcpRequest, toolsForScopes, type McpDeps } from "@/lib/mcp";
import {
  MCP_RESOURCE,
  authorizationServerMetadata,
  isValidRedirectUri,
  parseScopes,
  protectedResourceMetadata,
  verifyPkceS256,
  wwwAuthenticate,
} from "@/lib/mcp-oauth";

describe("MCP OAuth metadata", () => {
  it("advertises resource, issuer, DCR and S256 only", () => {
    const prm = protectedResourceMetadata();
    expect(prm.resource).toBe(MCP_RESOURCE);
    expect(prm.authorization_servers).toEqual(["https://replay.email"]);
    expect(prm.scopes_supported).toContain("email:send");
    expect(prm.scopes_supported).not.toContain("offline_access");
    const as = authorizationServerMetadata();
    expect(as.registration_endpoint).toContain("/oauth/register");
    expect(as.code_challenge_methods_supported).toEqual(["S256"]);
    expect(wwwAuthenticate()).toContain("resource_metadata=");
  });

  it("rejects unknown scopes and unsafe redirect URIs", () => {
    expect(parseScopes("email:send admin").ok).toBe(false);
    expect(parseScopes("").ok).toBe(true);
    expect(isValidRedirectUri("https://chatgpt.com/connector/oauth/abc")).toBe(true);
    expect(isValidRedirectUri("http://localhost:3000/callback")).toBe(true);
    expect(isValidRedirectUri("http://evil.example/callback")).toBe(false);
    expect(isValidRedirectUri("https://example.com/cb#frag")).toBe(false);
    expect(isValidRedirectUri("https://user:pass@example.com/cb")).toBe(false);
  });

  it("verifies PKCE S256 (RFC 7636 vector)", async () => {
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const challenge = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
    await expect(verifyPkceS256(verifier, challenge)).resolves.toBe(true);
    await expect(verifyPkceS256(verifier, "wrong")).resolves.toBe(false);
    await expect(verifyPkceS256("short", challenge)).resolves.toBe(false);
  });
});

const deps = (scopes: string[]): McpDeps => ({
  scopes,
  send: vi.fn(async () => ({ ok: true as const, id: "e1", status: "sent" })),
  list: vi.fn(async () => []),
  get: vi.fn(async () => null),
  domains: vi.fn(async () => [{ name: "yourapp.com", status: "verified", verified_at: null }]),
  suppressions: vi.fn(async () => []),
});

describe("scoped MCP tools", () => {
  it("lists only granted tools, with annotations", () => {
    expect(toolsForScopes(["email:read"]).map((t) => t.name)).toEqual([
      "list_emails",
      "get_email",
    ]);
    expect(toolsForScopes(undefined)).toHaveLength(5);
    const send = toolsForScopes(undefined).find((t) => t.name === "send_email");
    expect(send?.annotations.readOnlyHint).toBe(false);
    expect(send?.annotations.destructiveHint).toBe(true);
    expect(send?.annotations.openWorldHint).toBe(true);
    const domains = toolsForScopes(undefined).find((t) => t.name === "list_domains");
    expect(domains?.annotations.readOnlyHint).toBe(true);
    expect(domains?.annotations.title).toBeTruthy();
  });

  it("blocks send_email without email:send scope", async () => {
    const res = (await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "send_email",
          arguments: { from: "hello@yourapp.com", to: "u@example.com", subject: "Hi", text: "x" },
        },
      },
      deps(["email:read"]),
    )) as { error: { code: number; message: string } };
    expect(res.error.code).toBe(-32003);
    expect(res.error.message).toContain("insufficient_scope");
  });

  it("never executes a tool from a JSON-RPC notification (no id)", async () => {
    const d = deps(["email:send"]);
    const res = await handleMcpRequest(
      {
        jsonrpc: "2.0",
        method: "tools/call",
        params: {
          name: "send_email",
          arguments: { from: "hello@yourapp.com", to: "u@example.com", subject: "Hi", text: "x" },
        },
      },
      d,
    );
    expect(res).toBeNull();
    expect(d.send).not.toHaveBeenCalled();
  });

  it("serves domains/suppressions to granted scopes", async () => {
    const res = (await handleMcpRequest(
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "list_domains" } },
      deps(["domains:read"]),
    )) as { result: { structuredContent: { domains: { name: string }[] } } };
    expect(res.result.structuredContent.domains[0]?.name).toBe("yourapp.com");
  });
});
