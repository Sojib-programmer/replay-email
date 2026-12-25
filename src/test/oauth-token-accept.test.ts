import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { isApiPath, needsAcceptFallback, withAcceptFallback } from "@/lib/api-accept";

describe("OAuth token 406 HTML fix", () => {
  it("widens Accept: application/json on API routes only", () => {
    expect(needsAcceptFallback("/api/public/oauth/token", "application/json")).toBe(true);
    expect(needsAcceptFallback("/api/public/mcp", "application/json, text/event-stream")).toBe(true);
    expect(needsAcceptFallback("/api/public/oauth/token", "*/*")).toBe(false);
    expect(needsAcceptFallback("/api/public/oauth/token", "text/html,application/xhtml+xml")).toBe(false);
    expect(needsAcceptFallback("/api/public/oauth/token", null)).toBe(false);
    expect(needsAcceptFallback("/pricing", "application/json")).toBe(false);
    const headers = new Headers({ accept: "application/json" });
    withAcceptFallback(headers, "/api/public/oauth/token");
    expect(headers.get("accept")).toBe("application/json, */*;q=0");
  });

  it("start middleware runs accept fallback first and JSON-errors API routes", () => {
    const start = readFileSync("src/start.ts", "utf8");
    expect(start).toContain("apiAcceptMiddleware, errorMiddleware");
    expect(start).toContain("isApiPath");
    expect(isApiPath("/api/public/oauth/token")).toBe(true);
    expect(isApiPath("/oauth/authorize")).toBe(false);
  });

  it("token route always returns JSON, parses urlencoded explicitly", () => {
    const token = readFileSync("src/routes/api/public/oauth/token.ts", "utf8");
    expect(token).toContain("application/x-www-form-urlencoded");
    expect(token).toContain("URLSearchParams");
    expect(token).toContain("server_error");
    expect(token).not.toContain("text/html");
  });
});
