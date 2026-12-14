import { describe, expect, it } from "vitest";
import { CASE_STUDIES, caseBySlug } from "@/lib/case-studies";

describe("case studies honesty", () => {
  it("covers five use cases with unique slugs", () => {
    expect(CASE_STUDIES).toHaveLength(5);
    expect(new Set(CASE_STUDIES.map((c) => c.slug)).size).toBe(5);
  });
  it("only Kyify is live/Delivered", () => {
    expect(CASE_STUDIES.filter((c) => c.status === "live").map((c) => c.slug)).toEqual(["kyify"]);
    expect(caseBySlug("affilayer")?.status).toBe("seed-sent");
    for (const slug of ["resale", "marketplaces", "cyber"]) {
      expect(caseBySlug(slug)?.status).toBe("onboarding");
    }
  });
  it("every case states proof and not-proven limits", () => {
    for (const study of CASE_STUDIES) {
      expect(study.proof.length).toBeGreaterThan(0);
      expect(study.notProven.length).toBeGreaterThan(0);
      expect(study.domain).toMatch(/^tx\./);
    }
  });
});
