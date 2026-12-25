import { describe, expect, it } from "vitest";
import { scrubForSentry, sentryEnabled } from "../lib/sentry-scrub";
describe("sentry scrub", () => {
  it("removes emails and secrets", () => {
    expect(scrubForSentry("to a@b.com key sk-abc123")).toBe("to [email] key [secret]");
  });
  it("validates DSN shape", () => {
    expect(sentryEnabled("https://abc123publickey@o1.ingest.us.sentry.io/123")).toBe(true);
    expect(sentryEnabled(undefined)).toBe(false);
  });
});
