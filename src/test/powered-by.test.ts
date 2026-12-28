import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  POWERED_BY_HTML,
  poweredByHtml,
  poweredByText,
  withPoweredByFooter,
} from "@/lib/powered-by";

const count = (s: string) => s.match(/Powered by Replay/g)?.length ?? 0;

describe("Powered by Replay everywhere (Sojib 26 Dec 2026)", () => {
  it("appends linked footer to html and text", () => {
    expect(poweredByHtml("<p>Hi</p>")).toContain(POWERED_BY_HTML);
    expect(POWERED_BY_HTML).toContain('href="https://replay.email"');
    expect(poweredByText("Hi")).toBe("Hi\n\n—\nPowered by Replay\nhttps://replay.email");
  });

  it("inserts inside </body> for full documents", () => {
    const out = poweredByHtml("<html><body><p>Hi</p></body></html>");
    expect(out.indexOf("Powered by Replay")).toBeLessThan(out.indexOf("</body>"));
    expect(count(out)).toBe(1);
  });

  it("is idempotent — templates and retries never double it", () => {
    const once = withPoweredByFooter({ html: "<p>Hi</p>", text: "Hi" });
    const twice = withPoweredByFooter(once);
    expect(count(twice.html!)).toBe(1);
    expect(count(twice.text!)).toBe(1);
    expect(poweredByText("Hi\n\nPowered by Replay")).toBe("Hi\n\nPowered by Replay");
  });

  it("keeps missing body parts missing", () => {
    expect(withPoweredByFooter<{ html?: string; text?: string }>({ text: "Hi" }).html).toBeUndefined();
    expect(withPoweredByFooter<{ html?: string; text?: string }>({ html: "<p>Hi</p>" }).text).toBeUndefined();
  });

  it("is wired centrally into acceptEmail and the retry path", () => {
    const server = readFileSync("src/lib/email-api.server.ts", "utf8");
    expect(server).toContain("const input = withPoweredByFooter(rawInput)");
    expect(server).toContain("withPoweredByFooter({");
    // Every caller funnels through acceptEmail: API, MCP, Compose,
    // Mailbox, test sends.
    for (const f of [
      "src/routes/api/public/emails/index.ts",
      "src/routes/api/public/mcp.ts",
      "src/lib/dashboard.server.ts",
      "src/lib/mailbox.server.ts",
    ]) {
      expect(readFileSync(f, "utf8")).toContain("acceptEmail");
    }
  });

  it("docs and pricing disclose it on every plan; site footer carries no brand bar (28 Dec)", () => {
    expect(readFileSync("src/components/public-layout.tsx", "utf8")).not.toContain("Powered by Replay");
    expect(readFileSync("src/routes/docs.tsx", "utf8")).toContain("on every plan");
    expect(readFileSync("src/routes/pricing.tsx", "utf8")).toContain(
      "“Powered by Replay” footer on sent email",
    );
  });
});
