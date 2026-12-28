import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("src/routes/use-cases_.ai-agents.tsx", "utf8");
const home = readFileSync("src/routes/index.tsx", "utf8");
const useCases = readFileSync("src/routes/use-cases.tsx", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const llms = readFileSync("public/llms.txt", "utf8");
const lower = page.toLowerCase();

describe("ai-agents showcase honesty", () => {
  it("leads with agent send + owner control", () => {
    expect(page).toContain("Your AI agent can send email.");
    expect(page).toContain("You stay in control.");
    expect(home).toContain('to="/use-cases/ai-agents"');
  });

  it("names the real MCP route, tools and OAuth approval", () => {
    expect(page).toContain("https://replay.email/api/public/mcp");
    for (const tool of ["send_email", "list_emails", "get_email", "list_domains", "list_suppressions"]) {
      expect(page).toContain(tool);
    }
    expect(page).toContain("OAuth 2.1 with PKCE");
    expect(page).toContain("Revoke any time");
  });

  it("keeps guardrails and footer disclosure visible", () => {
    expect(page).toContain("Verified domain only");
    expect(page).toContain("Suppressions enforced");
    expect(page).toContain("Powered by Replay");
    expect(page).toContain("no paid removal");
    expect(page).toContain("not a cold-spam cannon");
  });

  it("makes no listing, latency or inbox claim", () => {
    expect(page).toContain("Directory listings are in preparation");
    expect(page).toContain("connecting by URL works now");
    expect(page).toContain("not inbox placement or an open");
    expect(lower).not.toContain("listed on chatgpt");
    expect(lower).not.toContain("guaranteed delivery");
    expect(lower).not.toContain("sub-second");
    expect(lower).not.toContain("/api/public/emails/send");
    expect(lower).not.toContain("rp_live_");
  });

  it("is linked and discoverable", () => {
    expect(useCases).toContain('to="/use-cases/ai-agents"');
    expect(sitemap).toContain("https://replay.email/use-cases/ai-agents");
    expect(llms).toContain("https://replay.email/use-cases/ai-agents");
  });
});
