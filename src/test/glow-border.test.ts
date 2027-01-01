import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// Sojib 1 Jan 2027: parent container conic-gradient + overflow hidden,
// inner card solid matching page, consistent gap, @property angle,
// keyframes rotate 360deg continuously.
describe("rotating border glow card", () => {
  const css = read("src/styles.css");
  const index = read("src/routes/index.tsx");

  it("registers a typed angle custom property", () => {
    expect(css).toContain("@property --glow-angle");
    expect(css).toContain('syntax: "<angle>"');
    expect(css).toContain("initial-value: 0deg");
  });

  it("parent is conic-gradient, overflow hidden, rotating 360 continuously", () => {
    expect(css).toContain(".glow-border {");
    expect(css).toContain("overflow: hidden;");
    expect(css).toContain("conic-gradient(\n      from var(--glow-angle)");
    expect(css).toContain("@keyframes glow-border-rotate");
    expect(css).toContain("--glow-angle: 360deg;");
    expect(css).toContain("animation: glow-border-rotate 6s linear infinite;");
  });

  it("inner card is solid page background with a consistent positioned gap", () => {
    expect(css).toContain(".glow-border-card {");
    expect(css).toContain("position: relative;");
    expect(css).toContain("margin: var(--glow-gap);");
    expect(css).toContain("--glow-gap: 2px;");
    expect(css).toContain("background: var(--background);");
    // --background is the body/page background token, matched exactly.
    expect(css).toContain("background-color: var(--color-background);");
  });

  it("homepage guide cards use parent + inner structure, reduced motion stops rotation", () => {
    expect(index).toContain('className="glow-border"');
    expect(index).toContain('className="glow-border-card p-6"');
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.glow-border \{\s*animation: none;/);
  });
});
