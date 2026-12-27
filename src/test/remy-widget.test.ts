import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const index = readFileSync("src/routes/index.tsx", "utf8");

describe("Remy widget embed (homepage only)", () => {
  it("loads the Interactalk widget script once with the Remy public key", () => {
    expect(index.match(/interactalk\.com\/widget\.js/g)).toHaveLength(1);
    expect(index).toContain(
      "wk_8b7ebe8e-7c37-4e20-afe0-763c729f17ba_516ce4aeb673c5db292073b928348b08",
    );
    expect(index).toContain("async: true");
  });

  it("Talk to Remy carries a Powered by Interactalk logo badge", () => {
    expect(index).toContain("<InteractalkBadge />");
    const badge = readFileSync("src/components/interactalk-badge.tsx", "utf8");
    expect(badge).toContain("Powered by");
    expect(badge).toContain("https://www.interactalk.com/");
    expect(badge).toContain("#2B84F6");
    expect(badge).toContain("#22D3EE");
    expect(badge).toContain(">interac</tspan>");
    expect(badge).toContain(">talk</tspan>");
    expect(badge).toContain("fixed");
  });

  it("homepage carries Powered by Replay in the shared site footer", () => {
    // 26 Dec 2026: powered-by everywhere supersedes the old guard.
    const layout = readFileSync("src/components/public-layout.tsx", "utf8");
    expect(layout).toContain("Powered by Replay");
    expect(index).toContain("PublicPage");
  });
});
