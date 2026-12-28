import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("src/routes/use-cases_.billing-with-airexpay.tsx", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");

describe("billing-with-airexpay use case honesty", () => {
  it("discloses ecosystem + early access + no settled payment", () => {
    expect(page).toContain("both MarketSync Global products");
    expect(page).toContain("controlled early");
    expect(page).toContain("No customer payment has settled through Airexpay yet");
    expect(page).toContain("Customer-live");
  });
  it("links reciprocally to Airexpay; no Powered by Replay in site footer (28 Dec)", () => {
    expect(page).toContain('href="https://airexpay.com"');
    expect(page).toContain('href="https://airexpay.com/case-studies/replay-email"');
    expect(page).toContain("Airexpay case study");
    // 28 Dec 2026: site footer brand bar removed; email footer unchanged.
    expect(readFileSync("src/components/public-layout.tsx", "utf8")).not.toContain("Powered by Replay");
    expect(page.toLowerCase()).not.toContain("sponsored");
  });
  it("makes no live-checkout or revenue claim", () => {
    expect(page.toLowerCase()).not.toContain("pay now with airexpay");
    expect(page.toLowerCase()).not.toContain("customers pay through airexpay");
  });
  it("uses the official Airexpay logo and pillar headline", () => {
    expect(page).toContain("Email that proves delivery. Billing that proves payment.");
    expect(page).toContain('src="https://airexpay.com/airexpay-logo-navy.png"');
    expect(page).toContain('alt="Airexpay"');
  });
  it("is in the sitemap", () => {
    expect(sitemap).toContain("https://replay.email/use-cases/billing-with-airexpay");
  });
});
