import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const docs = readFileSync("src/routes/docs.tsx", "utf8");

describe("docs A-Z", () => {
  it("covers connect routes, SDKs, MCP OAuth and limits", () => {
    for (const needle of [
      "Connect your app",
      "Google",
      "@replay-email/sdk",
      "replay_email",
      "packages/examples",
      "https://replay.email/api/public/mcp",
      "OAuth 2.1",
      "Powered by Replay",
      "on every plan",
      "no automatic overage",
    ]) {
      expect(docs).toContain(needle);
    }
    expect(docs).toContain("registry publishing is not done yet");
    expect(docs).toContain("SMTP submission");
    expect(docs).toContain("587 STARTTLS");
    expect(docs).not.toContain("SMTP submission is roadmap");
    expect(docs).toContain("Receiving into");
    expect(docs).toContain("enabled per domain by us");
    expect(docs).not.toContain("is not live yet; replies will not arrive");
    expect(docs).not.toContain("/api/public/emails/send");
    expect(docs).not.toContain("rp_live_");
  });
});
