import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { POSTS } from "@/lib/site-content";

const post = POSTS.find((p) => p.slug === "otp-email-not-received");
const route = readFileSync("src/routes/blog.$slug.tsx", "utf8");
const pillar = readFileSync("src/routes/use-cases_.auth-and-otp.tsx", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const llms = readFileSync("public/llms.txt", "utf8");
const llmsFull = readFileSync("public/llms-full.txt", "utf8");
const cover = readFileSync("src/components/article-cover.tsx", "utf8");

describe("OTP email not received article", () => {
  it("publishes the Wave 1 article with answer-first structure", () => {
    expect(post).toBeDefined();
    expect(post?.title).toBe("OTP email not received: 7 causes and fixes");
    expect(post?.seoTitle).toBe("OTP Email Not Received? 7 Causes and Fixes — Replay");
    expect(post?.date).toBe("2026-12-29");
    expect(post?.answer).toContain("Short answer:");
    expect(post?.sections).toHaveLength(9);
    expect(post?.faqs).toHaveLength(3);
    expect(post?.relatedSlugs).toEqual([
      "emails-going-to-spam-fix",
      "spf-dkim-dmarc-setup-guide",
      "email-queue-retries-and-backoff",
    ]);
  });

  it("keeps claims honest and current", () => {
    const text = JSON.stringify(post).toLowerCase();
    expect(text).toContain("delivered means the receiving mail server accepted");
    expect(text).toContain("does not prove inbox placement");
    expect(text).toContain("does not claim a delivery-time guarantee");
    expect(text).toContain("200 recipients over 30 days");
    expect(text).toContain("25 different recipients outside your own domains per day");
    expect(text).toContain("powered by replay");
    expect(text).toContain("hard cap");
    expect(text).not.toContain("amazon ses");
    expect(text).not.toContain("guaranteed delivery");
    expect(text).not.toContain("inbox placement rate is");
    expect(text).not.toContain("rp_live_");
    expect(text).not.toContain("/api/public/emails/send");
  });

  it("links the checker, pillar, template, spam guide and pricing", () => {
    const hrefs = post?.sections?.flatMap((section) => section.links?.map((link) => link.href) ?? []);
    expect(hrefs).toContain("/tools/email-auth-checker");
    expect(hrefs).toContain("/use-cases/auth-and-otp");
    expect(hrefs).toContain("/tools/email-templates#otp");
    expect(hrefs).toContain("/blog/emails-going-to-spam-fix");
    expect(hrefs).toContain("/pricing");
    expect(pillar).toContain('slug: "otp-email-not-received"');
  });

  it("renders visible FAQ with matching FAQ schema support", () => {
    expect(route).toContain('"@type": "FAQPage"');
    expect(route).toContain("post.faqs.map");
    expect(route).toContain("post.answer");
    expect(route).toContain("post.sections?.map");
  });

  it("is discoverable with a coded cover", () => {
    expect(sitemap).toContain("https://replay.email/blog/otp-email-not-received");
    expect(llms).toContain("https://replay.email/blog/otp-email-not-received");
    expect(llmsFull).toContain("https://replay.email/blog/otp-email-not-received");
    expect(cover).toContain('"otp-email-not-received"');
    expect(existsSync("public/covers/otp-email-not-received.svg")).toBe(true);
  });
});
