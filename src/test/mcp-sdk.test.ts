import { describe, expect, it, vi } from "vitest";

import { allCountries, searchCountries } from "@/lib/countries";
import { handleMcpRequest, type McpDeps } from "@/lib/mcp";
import { Replay, ReplayError } from "../../packages/sdk/src/index";

const deps: McpDeps = {
  send: vi.fn(async () => ({ ok: true as const, id: "email-1", status: "queued" })),
  list: vi.fn(async () => [
    {
      id: "email-1",
      from: "hello@yourapp.com",
      to: ["user@example.com"],
      subject: "Welcome",
      status: "queued",
      created_at: "2026-12-10T00:00:00Z",
    },
  ]),
  get: vi.fn(async (id: string) =>
    id === "00000000-0000-4000-8000-000000000001"
      ? {
          id,
          from: "hello@yourapp.com",
          to: ["user@example.com"],
          subject: "Welcome",
          status: "sent",
          created_at: "2026-12-10T00:00:00Z",
        }
      : null,
  ),
};

describe("MCP handler", () => {
  it("initializes and lists the five tools", async () => {
    const init = (await handleMcpRequest(
      { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
      deps,
    )) as { result: { serverInfo: { name: string } } };
    expect(init.result.serverInfo.name).toBe("replay");

    const list = (await handleMcpRequest(
      { jsonrpc: "2.0", id: 2, method: "tools/list" },
      deps,
    )) as { result: { tools: { name: string }[] } };
    expect(list.result.tools.map((t) => t.name)).toEqual([
      "send_email",
      "list_emails",
      "get_email",
      "list_domains",
      "list_suppressions",
    ]);
  });

  it("calls send_email through injected deps and validates input", async () => {
    const ok = (await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "send_email",
          arguments: {
            from: "hello@yourapp.com",
            to: "user@example.com",
            subject: "Welcome",
            text: "Hi",
          },
        },
      },
      deps,
    )) as { result: { structuredContent: { id: string } } };
    expect(ok.result.structuredContent.id).toBe("email-1");

    const bad = (await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "send_email", arguments: { from: "nope" } },
      },
      deps,
    )) as { result: { isError: boolean } };
    expect(bad.result.isError).toBe(true);
  });

  it("lists, gets, and rejects unknown tools/methods", async () => {
    const list = (await handleMcpRequest(
      { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "list_emails" } },
      deps,
    )) as { result: { structuredContent: { emails: unknown[] } } };
    expect(list.result.structuredContent.emails).toHaveLength(1);

    const missing = (await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 6,
        method: "tools/call",
        params: { name: "get_email", arguments: { id: "not-a-uuid" } },
      },
      deps,
    )) as { result: { isError: boolean } };
    expect(missing.result.isError).toBe(true);

    const unknown = (await handleMcpRequest(
      { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "delete_all" } },
      deps,
    )) as { error: { code: number } };
    expect(unknown.error.code).toBe(-32602);
  });
});

describe("SDK client", () => {
  it("sends, lists and gets with bearer auth", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>)["authorization"]).toBe("Bearer rp_test");
      if (init?.method === "POST") return Response.json({ id: "email-1", status: "queued" });
      if (String(url).includes("limit=")) return Response.json({ emails: [{ id: "email-1" }] });
      return Response.json({ id: "email-1", status: "sent" });
    });
    const replay = new Replay({
      apiKey: "rp_test",
      baseUrl: "https://replay.example/",
      fetch: fetchMock as unknown as typeof fetch,
    });
    await expect(
      replay.emails.send({
        from: "hello@yourapp.com",
        to: "user@example.com",
        subject: "Welcome",
        text: "Hi",
      }),
    ).resolves.toEqual({ id: "email-1", status: "queued" });
    await expect(replay.emails.list(5)).resolves.toHaveLength(1);
    await expect(replay.getEmail("email-1")).resolves.toMatchObject({ status: "sent" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://replay.example/api/public/emails");
  });

  it("throws ReplayError on API errors", async () => {
    const replay = new Replay({
      apiKey: "rp_bad",
      fetch: (async () =>
        Response.json(
          { name: "unauthorized", message: "Missing or invalid API key" },
          { status: 401 },
        )) as typeof fetch,
    });
    await expect(replay.listEmails()).rejects.toBeInstanceOf(ReplayError);
  });
});

describe("countries", () => {
  it("provides a full searchable list", () => {
    const countries = allCountries();
    expect(countries.length).toBeGreaterThan(200);
    expect(searchCountries(countries, "bangladesh")[0]).toEqual({
      code: "BD",
      name: "Bangladesh",
    });
    expect(searchCountries(countries, "US")[0]?.name).toContain("United States");
  });
});
