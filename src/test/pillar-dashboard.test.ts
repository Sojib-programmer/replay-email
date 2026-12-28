import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");
const product = read("src/routes/product.tsx");
const features = read("src/routes/features.tsx");
const developers = read("src/routes/developers.tsx");
const inbox = read("src/routes/inbox.tsx");
const useCases = read("src/routes/use-cases.tsx");
const home = read("src/routes/index.tsx");
const panel = read("src/components/dashboard-showcase.tsx");

describe("pillar dashboard showcase", () => {
  it("product page tours every dashboard area one by one", () => {
    for (const v of ["overview", "activity", "domains", "mailbox", "webhooks", "keys"]) {
      expect(product).toContain(`variant: "${v}"`);
      expect(panel).toContain(`${v}: {`);
    }
    expect(product).toContain("FAQPage");
    expect(product).toContain("Start free");
    expect(product).toContain("Powered by Replay footer");
  });

  it("panels are example-labelled with no invented counts", () => {
    expect(panel).toContain("Example activity");
    expect(panel).not.toMatch(/revenue|customers|10,000|50,000/);
  });

  it("each pillar page carries its own useful panel", () => {
    expect(features).toContain('variant="activity"');
    expect(features).toContain('variant="domains"');
    expect(developers).toContain('variant="keys"');
    expect(developers).toContain('variant="webhooks"');
    expect(developers).toContain("FAQPage");
    expect(inbox).toContain('variant="mailbox"');
    expect(useCases).toContain('variant="activity"');
  });

  it("homepage stays light and links deeper", () => {
    expect(home).not.toContain("AutomationShowcase");
    expect(home).not.toContain("ArchitectureFlow");
    expect(home).toContain('to="/product"');
    expect(home).toContain('to="/developers"');
  });
});
