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
  it("press page offers the wordmark, not the envelope", () => {
    const press = read("src/routes/press.tsx");
    expect(press).toContain("Black REPLAY wordmark, transparent background");
    expect(press.toLowerCase()).not.toContain("envelope");
  });
});
