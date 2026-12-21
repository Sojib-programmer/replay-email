import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const index = readFileSync("src/routes/index.tsx", "utf8");

describe("Remy widget embed (homepage only)", () => {
  it("loads the Interactalk widget script once with the Remy public key", () => {
    expect(index.match(/interactalk\.com\/widget\.js/g)).toHaveLength(1);
    expect(index).toContain(
      "wk_8b7ebe8e-7c37-4e20-afe0-763c729f17ba_516ce4aeb673c5db292073b928348b08",
    );
    expect(index).toContain("async: true");
  });

  it("carries no powered-by wording", () => {
    expect(index.toLowerCase()).not.toContain("powered by");
  });
});
