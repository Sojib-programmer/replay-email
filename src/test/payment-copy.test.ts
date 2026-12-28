import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// 27 Dec 2026: pricing payment section exposed backend providers/mechanics.
// Public marketing copy is capability-only (card / invoice / local payment);
// provider names stay in Billing checkout and the legal DPA disclosure.
const PUBLIC_MARKETING = [
  "src/routes/pricing.tsx",
  "src/lib/site-content.ts",
  "src/routes/features.tsx",
  "src/routes/compare.tsx",
  "src/routes/contact.tsx",
  "src/routes/roadmap.tsx",
  "public/llms.txt",
  "public/llms-full.txt",
];

describe("payment copy: capability, not backend", () => {
  it("no payment-provider names on public marketing surfaces", () => {
    for (const f of PUBLIC_MARKETING) {
      expect(read(f), f).not.toMatch(/\b(Whop|Contra|EPS)\b/);
    }
  });

  it("no internal checkout mechanics on pricing", () => {
    const pricing = read("src/routes/pricing.tsx");
    expect(pricing).not.toContain("checkout link is not shown");
    expect(pricing).not.toContain("invoice request instead");
    expect(pricing).not.toContain("verified payment");
  });

  it("pricing sections are short and value-first", () => {
    const pricing = read("src/routes/pricing.tsx");
    expect(pricing).toContain("Simple pricing. No surprise bills.");
    expect(pricing).toContain("Start free — 200 emails, no card.");
    expect(pricing).toContain("Need more? Top up, don’t upgrade.");
    expect(pricing).toContain("Pay your way");
    expect(pricing).toContain("Card (USD)");
    expect(pricing).toContain("Invoice (USD)");
    expect(pricing).toContain("Local payment (BDT)");
    expect(pricing).toContain("Pay yearly. Get 2 months free.");
    expect(pricing).toContain("$90");
    expect(pricing).toContain("$190");
    expect(pricing).toContain("$490");
    expect(pricing).toContain("365 days");
    expect(pricing).toContain("Powered by");
    expect(pricing).not.toContain("AutomationShowcase");
    expect(pricing).not.toContain("AgentFlow");
  });

  it("plan cards lead with value, keep honest limits", () => {
    const content = read("src/lib/site-content.ts");
    expect(content).toContain("Hard cap — no surprise overage");
    expect(content).toContain("Card, invoice or local BDT payment");
    expect(content).toContain("forwarding aliases (concierge pilot)");
    expect(content).not.toContain("Managed sending infrastructure");
    expect(content).not.toContain("Hosted Replay workspace");
  });
});
