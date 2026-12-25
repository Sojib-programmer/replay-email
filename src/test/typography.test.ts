import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// Sojib 25 Dec 2026: typography like Interactalk/AffiLayer density,
// comfortable at 100% zoom — hero 44px cap, body 15px.
describe("typography density", () => {
  const css = read("src/styles.css");

  it("body and base are 15px", () => {
    expect(css).toContain("font-size: 15px;");
    expect(css).toContain("--text-base: 0.9375rem;");
    expect(css).not.toContain("font-size: 16px;");
  });

  it("scale caps hero at 44px (text-6xl = 2.75rem)", () => {
    expect(css).toContain("--text-6xl: 2.75rem;");
    expect(css).toContain("--text-5xl: 2.25rem;");
    expect(css).toContain("--text-3xl: 1.625rem;");
    expect(css).toContain("--text-lg: 1.0625rem;");
  });

  it("homepage hero is 36px mobile / 44px desktop, never larger", () => {
    const home = read("src/routes/index.tsx");
    expect(home).toContain("text-[2.25rem]");
    expect(home).toContain("sm:text-[2.75rem]");
    expect(home).not.toContain("text-6xl");
    expect(home).not.toContain("text-7xl");
  });

  it("page heroes stay under the 44px cap", () => {
    for (const p of [
      "src/components/public-layout.tsx",
      "src/routes/use-cases_.billing-with-airexpay.tsx",
    ]) {
      const s = read(p);
      expect(s).toContain("sm:text-[2.5rem]");
      expect(s).not.toContain("3.25rem");
    }
  });

  it("inputs stay 16px on mobile so iOS does not zoom on focus", () => {
    expect(read("src/components/ui/input.tsx")).toContain("text-[16px]");
    expect(read("src/components/ui/textarea.tsx")).toContain("text-[16px]");
    expect(read("src/routes/partnership.tsx")).toContain("text-[16px]");
  });
});
