import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { DRY_RUN_SAMPLE, dryRunPayload } from "@/lib/dry-run";

const read = (p: string) => readFileSync(`${process.cwd()}/src/${p}`, "utf8");

describe("funnel fixes 26 Dec 2026", () => {
  it("auth always lands on /overview, no waitlist claim", () => {
    const auth = read("routes/auth.tsx");
    expect(auth).not.toContain('navigate({ to: "/emails"');
    expect(auth.toLowerCase()).not.toContain("waitlist");
    expect(auth).toContain("your account is ready");
    expect(auth).toContain("/oauth/authorize"); // return-to preserved
  });
  it("send test disabled without verified domain, with explanation", () => {
    const emails = read("routes/_authenticated/emails.index.tsx");
    expect(emails).toContain("verifiedDomains.length === 0");
    expect(emails).toContain("Send test needs a verified domain");
  });
  it("overview stepper is state-aware with first-key deep link", () => {
    const overview = read("routes/_authenticated/overview.tsx");
    expect(overview).toContain("setupDone");
    expect(overview).toContain('create: "first"');
    expect(overview).toContain("DryRunTester");
    const keys = read("routes/_authenticated/api-keys.tsx");
    expect(keys).toContain('createParam === "first"');
    expect(keys).toContain("Never auto-mint");
  });
  it("dry run validates without sending", () => {
    const ok = dryRunPayload(DRY_RUN_SAMPLE, ["your-domain.com"]);
    expect(ok.ok).toBe(true);
    expect(ok.recipients).toBe(1);
    expect(ok.webhookTestEvent?.["test"]).toBe(true);
    const noDomain = dryRunPayload(DRY_RUN_SAMPLE, []);
    expect(noDomain.ok).toBe(true);
    expect(noDomain.warnings[0]).toContain("No verified domain");
    expect(dryRunPayload("not json").ok).toBe(false);
    expect(dryRunPayload(JSON.stringify({ from: "bad", to: [], subject: "" })).ok).toBe(false);
  });
});
