import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// Sojib 25 Dec 2026: glassmorphism on the main homepage cards only.
describe("homepage glass cards", () => {
  const css = read("src/styles.css");

  it("glass is scoped to the homepage main wrapper", () => {
    expect(read("src/routes/index.tsx")).toContain('mainClassName="home-glass-cards"');
    expect(css).toContain(".home-glass-cards .premium-card");
    expect(css).toContain(".home-glass-cards .uc-shell");
    // No unscoped premium-card glass: other pages keep solid cards.
    expect(css).not.toMatch(/^\s*\.premium-card\s*\{[^}]*backdrop-filter/m);
  });

  it("frosted surface with blur, highlight edge and opaque fallback", () => {
    expect(css).toContain("backdrop-filter: blur(18px) saturate(1.6);");
    expect(css).toContain("inset 0 1px 0 oklch(1 0 0 / 95%)");
    expect(css).toContain("@supports not ((backdrop-filter: blur(1px))");
  });

  it("shared layout only opts in via the explicit prop", () => {
    const layout = read("src/components/public-layout.tsx");
    expect(layout).toContain("mainClassName?: string;");
    expect(layout).not.toContain("home-glass-cards");
  });
});
