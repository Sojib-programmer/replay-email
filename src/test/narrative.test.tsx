import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  PROOF_WALL_CHIPS,
  PROOF_WALL_MAIL_TYPES,
  PROOF_WALL_PRODUCTS,
  ProofWall,
} from "@/components/proof-wall";

const read = (p: string) => readFileSync(path.resolve(process.cwd(), p), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(path.resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = path.join(dir, name);
    return statSync(path.resolve(process.cwd(), rel)).isDirectory()
      ? sourceFiles(rel)
      : /\.(tsx?|md)$/.test(name)
        ? [rel]
        : [];
  });
}

describe("narrative proof wall", () => {
  it("shows Delivered-proven ecosystem products, Replay chips and delivered mail types", () => {
    render(<ProofWall />);
    for (const name of PROOF_WALL_PRODUCTS) expect(screen.getByText(name)).toBeTruthy();
    for (const chip of PROOF_WALL_CHIPS) expect(screen.getByText(chip)).toBeTruthy();
    for (const mail of PROOF_WALL_MAIL_TYPES) expect(screen.getByText(mail)).toBeTruthy();
    expect(screen.getAllByText("Delivered")).toHaveLength(PROOF_WALL_MAIL_TYPES.length);
    expect(screen.getByText(/MarketSync Global ecosystem products, not external/)).toBeTruthy();
    expect(screen.getByText("Live products sending today")).toBeTruthy();
    expect(screen.getByText("Real mail types, delivered")).toBeTruthy();
  });

  it("homepage hero carries the narrative headline, not the old API headline", () => {
    const index = read("src/routes/index.tsx");
    expect(index).toContain("proof it arrived");
    expect(index).toContain("whole ecosystem of live products");
    expect(index).toContain("<ProofWall />");
    expect(index).not.toContain("The email API you own");
    expect(read("src/routes/__root.tsx")).not.toContain("The email API you own");
  });

  it("case-studies and press carry the narrative headline, boilerplate and wall", () => {
    const cases = read("src/routes/case-studies.index.tsx");
    expect(cases).toContain("Real products. Real mail. Delivered.");
    expect(cases).toContain("<ProofWall />");
    const press = read("src/routes/press.tsx");
    expect(press).toContain("email\n            infrastructure for apps and AI agents");
    expect(press).toContain("Launched 10 December 2026");
    expect(press).toContain("<ProofWall />");
  });

  it("showcase mock labels the overview route, not dashboard", () => {
    const showcase = read("src/components/showcase.tsx");
    expect(showcase).toContain("replay.email/overview");
    expect(showcase.toLowerCase()).not.toContain("replay.email/dashboard");
  });

  it("Powered by Replay everywhere (Sojib 26 Dec 2026 supersedes no-footer)", () => {
    // Central send footer + site footer + disclosure surfaces.
    expect(read("src/lib/powered-by.ts")).toContain("Powered by Replay");
    expect(read("src/lib/email-api.server.ts")).toContain("withPoweredByFooter(rawInput)");
    expect(read("src/components/public-layout.tsx")).toContain("Powered by Replay");
    expect(read("src/routes/docs.tsx")).toContain("Powered by Replay");
    expect(read("src/routes/pricing.tsx")).toContain("Powered by Replay");
    expect(read("README.md")).toMatch(/powered by replay/i);
    // No leftover paid-removal / no-footer promises anywhere in src.
    const leftovers = [...sourceFiles("src/components"), ...sourceFiles("src/routes"), ...sourceFiles("src/lib")]
      .filter((f) => /paid[^.\n]{0,40}removes it|paid, no footer|never carry a footer|no powered-by/i.test(read(f)));
    expect(leftovers).toEqual([]);
  });
});
