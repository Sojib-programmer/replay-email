import { describe, expect, it } from "vitest";
import { EMAIL_TEMPLATES } from "@/lib/email-templates";

describe("email templates", () => {
  it("covers the seven named uses with unique ids", () => {
    expect(EMAIL_TEMPLATES.map((t) => t.id)).toEqual([
      "otp", "welcome", "password-reset", "invoice", "order", "alert", "newsletter",
    ]);
  });
  it("every template has subject, text and html with placeholders", () => {
    for (const t of EMAIL_TEMPLATES) {
      expect(t.subject.length).toBeGreaterThan(3);
      expect(t.text).toContain("{{");
      expect(t.html).toContain("{{");
      // Powered by everywhere (26 Dec 2026): every variant, text too,
      // no paid removal.
      expect(t.html).toContain("Powered by Replay");
      expect(t.htmlEnterprise).toContain("Powered by Replay");
      expect(t.htmlPaid).toContain("Powered by Replay");
      expect(t.text).toContain("Powered by Replay");
    }
  });
  it("newsletter carries unsubscribe, reset carries expiry", () => {
    expect(EMAIL_TEMPLATES.find((t) => t.id === "newsletter")?.text).toContain("unsubscribe_url");
    expect(EMAIL_TEMPLATES.find((t) => t.id === "password-reset")?.text).toContain("expires");
  });
});
