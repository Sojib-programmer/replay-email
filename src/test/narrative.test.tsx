import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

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

describe("public brand attribution rule", () => {
  it("no Powered by wording outside the free-template exception", () => {
    // Sole exception (21 Dec): free-trial universal templates in
    // src/lib/email-templates.ts may carry the footer; paid removes it.
    const offenders = [...sourceFiles("src/components"), ...sourceFiles("src/routes"), ...sourceFiles("src/lib")]
      .filter((f) => f !== path.join("src/lib", "email-templates.ts"))
      .filter((f) => /powered by replay/i.test(read(f)));
    expect(offenders).toEqual([]);
    expect(read("README.md")).not.toMatch(/powered by replay/i);
  });
});
