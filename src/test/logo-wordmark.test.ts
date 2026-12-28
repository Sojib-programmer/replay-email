import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("REPLAY wordmark", () => {
  it("header/footer Logo is the black transparent wordmark, no duplicate text", () => {
    const logo = read("src/components/logo.tsx");
    expect(logo).toContain("/logo-wordmark-black.svg");
    expect(logo).toContain('alt="Replay"');
    expect(logo).not.toContain("/logo.png");
  });
  it("wordmark SVG embeds a transparent RGBA PNG (856x176, colour type 6)", () => {
    // The binary PNG is not in the text-only GitHub sync; the shipped
    // asset is the SVG with the transparent PNG embedded as a data URI.
    const svg = read("public/logo-wordmark-black.svg");
    expect(svg).toContain('viewBox="0 0 856 176"');
    const match = svg.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
    expect(match).toBeTruthy();
    const buf = Buffer.from(match?.[1] ?? "", "base64");
    expect(buf.subarray(1, 4).toString()).toBe("PNG");
    expect(buf[25]).toBe(6); // RGBA
    expect(buf.readUInt32BE(16)).toBe(856);
    expect(buf.readUInt32BE(20)).toBe(176);
  });
  it("display headings use the wordmark inline, never heading-font Replay (Sojib 27 Dec)", () => {
    const logo = read("src/components/logo.tsx");
    expect(logo).toContain("WordmarkInline");
    expect(logo).toContain("h-[0.78em]");
    // FinalCta is the shared CTA on ~28 public pages: "Join" + wordmark.
    const layout = read("src/components/public-layout.tsx");
    expect(layout).toContain("Join <WordmarkInline />");
    expect(layout).not.toContain(">Join Replay<");
    for (const f of ["src/routes/index.tsx", "src/routes/about.tsx", "src/routes/early-access.tsx"]) {
      expect(read(f)).toContain("<WordmarkInline />");
    }
    // Spread everywhere (Sojib 27 Dec): BrandText swaps Replay -> wordmark
    // in hero/feature/blog/changelog titles, auth/oauth headings + buttons.
    expect(logo).toContain("BrandText");
    expect(logo).toContain("/logo-wordmark-white.svg");
    expect(layout).toContain("<BrandText text={title} />");
    expect(layout).toContain("<BrandText text={f.title} />");
    for (const f of [
      "src/routes/auth.tsx",
      "src/routes/oauth.authorize.tsx",
      "src/routes/tools/email-templates.tsx",
      "src/routes/changelog.tsx",
      "src/routes/blog.$slug.tsx",
    ]) {
      expect(read(f)).toContain("BrandText");
    }
    // Press typography specimen shows the artwork, never retyped Replay.
    const press = read("src/routes/press.tsx");
    expect(press).toContain("never retype it in a font");
    expect(press).not.toContain('text-4xl font-bold tracking-tight">Replay<');
  });
  it("backgroundless envelope + replay-arrow icon sits beside the unchanged wordmark (Sojib 28 Dec)", () => {
    const logo = read("src/components/logo.tsx");
    expect(logo).toContain("/logo-icon.svg");
    expect(logo).toContain("/logo-wordmark-black.svg");
    for (const f of ["public/logo-icon.svg", "public/favicon.svg", "public/press/replay-icon.svg"]) {
      const svg = read(f);
      expect(svg).toContain("#2E2BFF"); // blue envelope body + replay arrow
      expect(svg).toContain("#FFFFFF"); // white flap
      expect(svg).not.toContain("#0B1F4B"); // no navy tile / background
      expect(svg).not.toContain("#2EE6A8"); // speed-line mark retired
    }
    expect(read("src/routes/press.tsx")).toContain("Backgroundless envelope with replay arrow");
    expect(read("src/components/loading.tsx")).toContain("/logo-icon.svg");
    expect(read("src/components/showcase.tsx")).toContain("/logo-icon.svg");
  });
  it("press page offers the wordmark and the envelope-arrow icon", () => {
    const press = read("src/routes/press.tsx");
    expect(press).toContain("Black REPLAY wordmark, transparent background");
    expect(press.toLowerCase()).not.toContain("speed-mail");
  });
});
