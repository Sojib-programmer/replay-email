import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// Sojib 27 Dec 2026: coded icon set, email types, fintech style, own SVG,
// spread across the showcase.
describe("email type icon set", () => {
  const icons = read("src/components/email-type-icons.tsx");

  it("covers every template + use-case email type with own SVG paths", () => {
    for (const t of [
      "otp",
      "welcome",
      "password-reset",
      "invoice",
      "order",
      "alert",
      "newsletter",
      "notification",
      "marketplace",
      "forwarding",
      "agent",
      "webhook",
    ]) {
      expect(icons).toContain(`"${t}"`);
    }
    expect(icons).toContain("data-email-type-icon");
    expect(icons).not.toContain("lucide");
  });

  it("is spread across showcase surfaces", () => {
    expect(read("src/components/use-cases.tsx")).toContain("EmailTypeIcon");
    expect(read("src/routes/tools/email-templates.tsx")).toContain("EmailTypeIcon");
  });
});
