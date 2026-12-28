import { describe, expect, it } from "vitest";

import { isChallengeReply, isOwnWebhookHost } from "@/lib/webhook-ownership";

describe("webhook ownership", () => {
  it("trusts only hosts on the account's verified domains", () => {
    expect(isOwnWebhookHost("https://api.example.com/hook", ["example.com"])).toBe(true);
    expect(isOwnWebhookHost("https://example.com/hook", ["example.com"])).toBe(true);
    expect(isOwnWebhookHost("https://notexample.com/hook", ["example.com"])).toBe(false);
    expect(isOwnWebhookHost("https://example.com.evil.io/hook", ["example.com"])).toBe(false);
    expect(isOwnWebhookHost("https://example.com/hook", [])).toBe(false);
  });
  it("accepts the code alone, not a page that echoes the request", () => {
    expect(isChallengeReply("abc", "abc")).toBe(true);
    expect(isChallengeReply('{"challenge":"abc"}', "abc")).toBe(true);
    expect(isChallengeReply('{"type":"endpoint.verification","challenge":"abc"}', "abc")).toBe(false);
    expect(isChallengeReply('{"json":{"challenge":"abc"}}', "abc")).toBe(false);
    expect(isChallengeReply("ok", "abc")).toBe(false);
  });
});
