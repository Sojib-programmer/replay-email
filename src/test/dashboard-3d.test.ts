import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// 27 Dec 2026: 3D dashboard showcase, Replay's own look. Example activity
// only — the reference image's Google Analytics numbers must never appear.
describe("3D dashboard showcase", () => {
  it("is a tilted device with floating Replay proof panels", () => {
    const src = read("src/components/showcase.tsx");
    expect(src).toContain("dash3d-scene");
    expect(src).toContain("Delivery proof");
    expect(src).toContain("Domain verified");
    expect(src).toContain("POST /api/public/emails");
    expect(src).toContain("Example activity");
    expect(src).toContain("Powered by Replay");
  });

  it("uses real CSS 3D and calms down on mobile + reduced motion", () => {
    const css = read("src/styles.css");
    expect(css).toContain("perspective: 1400px");
    expect(css).toContain("rotateY(-16deg)");
    expect(css).toContain("translateZ(76px)");
    expect(css).toContain("rotateY(-10deg)");
    expect(css).toContain(".dash3d-float { animation: none; }");
  });

  it("homepage follows a guide pattern: intro, then numbered chapters", () => {
    const home = read("src/routes/index.tsx");
    expect(home).toContain("Explore <WordmarkInline /> in three chapters");
    expect(home).toContain("Send from your own domain");
    expect(home).toContain("See proof on every send");
    expect(home).toContain("Grow without surprise bills");
    expect(home).not.toContain("Before and after");
  });

  it("carries no borrowed analytics metrics or branding", () => {
    const src = read("src/components/showcase.tsx");
    for (const banned of ["74K", "$652K", "2.99%", "98K", "Google Analytics", "Master View"]) {
      expect(src).not.toContain(banned);
    }
  });
});
