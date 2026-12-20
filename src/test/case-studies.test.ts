import { describe, expect, it } from "vitest";
import { CASE_STUDIES, caseBySlug } from "@/lib/case-studies";

describe("case studies honesty", () => {
  it("covers five use cases with unique slugs", () => {
    expect(CASE_STUDIES).toHaveLength(5);
    expect(new Set(CASE_STUDIES.map((c) => c.slug)).size).toBe(5);
  });
  it("Delivered cases live, AffiLayer seed only (21 Dec proof)", () => {
    expect(CASE_STUDIES.filter((c) => c.status === "live").map((c) => c.slug)).toEqual([
      "kyify",
      "resale",
      "marketplaces",
      "cyber",
    ]);
    expect(caseBySlug("affilayer")?.status).toBe("seed-sent");
    expect(JSON.stringify(CASE_STUDIES)).not.toMatch(/103 listings|3 production emails/);
  });
  it("every case states proof and not-proven limits", () => {
    for (const study of CASE_STUDIES) {
      expect(study.proof.length).toBeGreaterThan(0);
      expect(study.notProven.length).toBeGreaterThan(0);
      expect(study.domain).toMatch(/^tx\./);
    }
  });
});
