import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const robots = readFileSync("public/robots.txt", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const guidesIndex = readFileSync("src/routes/guides.index.tsx", "utf8");

describe("GSC blocked / redirect / not-found guards", () => {
  it("robots closes private and redirect-only routes for every group", () => {
    for (const path of ["/mailbox", "/oauth/", "/reset-password", "/email-activity"]) {
      expect(robots.split(`Disallow: ${path}`).length - 1).toBe(2);
    }
  });

  it("sitemap lists only indexable canonical URLs", () => {
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1] ?? "");
    expect(urls).toContain("https://replay.email/guides");
    for (const url of urls) {
      expect(url.startsWith("https://replay.email")).toBe(true);
      expect(url).not.toMatch(/\/(overview|emails|templates|domains|api-keys|webhooks|suppressions|settings|team|billing|auth|mailbox|oauth|reset-password|email-activity)(\/|$)/);
      if (url !== "https://replay.email/") expect(url.endsWith("/")).toBe(false);
    }
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("guides hub exists and links every guide (no /guides 404)", () => {
    for (const slug of [
      "transactional-email-api",
      "email-deliverability",
      "email-authentication",
      "self-hosted-email",
    ]) {
      expect(guidesIndex).toContain(`/guides/${slug}`);
      expect(sitemap).toContain(`https://replay.email/guides/${slug}`);
    }
  });
});
