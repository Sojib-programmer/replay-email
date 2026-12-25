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
  it("wordmark PNG is transparent (RGBA, corner alpha 0 in IHDR colour type 6)", () => {
    const buf = readFileSync(join(root, "public/logo-wordmark-black.png"));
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
