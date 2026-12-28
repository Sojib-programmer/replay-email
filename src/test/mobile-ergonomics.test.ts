import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// 26 Dec 2026 mobile ergonomics: hero pills, discoverable table scroll,
// compact proof wall, no 224px min-width overflow in dashboard filters.
describe("mobile ergonomics", () => {
  it("hero showcases the free trial only, no pricing pills", () => {
    const home = read("src/routes/index.tsx");
    expect(home).toContain("Free trial · 200 emails · no card");
    expect(home).not.toContain('aria-label="Pricing at a glance"');
    expect(home).not.toContain("Launch $9/mo · 10,000");
    expect(home).not.toContain("Starter $19/mo · 50,000");
    expect(home).not.toContain("Growth $49/mo · 200,000");
    expect(home).not.toContain("Start free, $9 when you grow");
  });

  it("wide tables carry a mobile swipe cue and edge fade", () => {
    const cue = read("src/components/scroll-table.tsx");
    expect(cue).toContain("sm:hidden");
    expect(cue).toContain("pointer-events-none");
    expect(read("src/routes/index.tsx")).toContain("Swipe to compare");
    expect(read("src/routes/compare.tsx")).toContain("Swipe to compare all providers");
    expect(read("src/routes/_authenticated/domains.tsx")).toContain("Swipe to see all DNS columns");
  });

  it("proof wall compacts on mobile, desktop size restored at sm", () => {
    const wall = read("src/components/proof-wall.tsx");
    expect(wall).toContain("min-h-9");
    expect(wall).toContain("sm:min-h-11");
    expect(wall).not.toContain("<br />Message history");
  });

  it("dashboard filters cannot overflow a 320px phone", () => {
    for (const f of ["src/routes/_authenticated/emails.index.tsx", "src/routes/_authenticated/domains.tsx"]) {
      const src = read(f);
      expect(src.replaceAll("sm:min-w-56", "")).not.toContain("min-w-56");
      expect(src).toContain("min-w-0");
    }
    const emails = read("src/routes/_authenticated/emails.index.tsx");
    expect(emails).toContain("hidden text-right sm:table-cell");
  });

  it("FAQ summaries are 44px touch targets", () => {
    expect(read("src/routes/index.tsx")).toContain("flex min-h-11 cursor-pointer items-center");
  });
});
