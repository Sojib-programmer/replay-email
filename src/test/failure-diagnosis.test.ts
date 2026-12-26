import { describe, expect, it } from "vitest";

import { MAX_ERROR_CHARS, diagnosisFacts, diagnosisSchema, isDiagnosable } from "../lib/failure-diagnosis";

describe("failure diagnosis rules", () => {
  it("only failed, bounced or complained emails can be diagnosed", () => {
    expect(["failed", "bounced", "complained", "Bounced"].map(isDiagnosable)).toEqual([true, true, true, true]);
    expect(["sent", "delivered", "queued"].map(isDiagnosable)).toEqual([false, false, false]);
  });

  it("never passes a recipient mailbox name, only domains", () => {
    const facts = diagnosisFacts({
      status: "bounced",
      error: "550 5.1.1 <jane.doe@example.com>: user unknown",
      from_address: "Acme <hello@acme.io>",
      to_addresses: ["jane.doe@example.com", "sam@example.com", "x@other.org"],
      delivery_attempts: 2,
    });
    expect(JSON.stringify(facts)).not.toMatch(/jane|sam@|hello@/);
    expect(facts.error).toBe("550 5.1.1 <[address]@example.com>: user unknown");
    expect(facts.recipientDomains).toEqual(["example.com", "other.org"]);
    expect(facts.senderDomain).toBe("acme.io");
    expect(facts.attempts).toBe(2);
  });

  it("caps the error text and keeps a missing error as null", () => {
    const base = { status: "failed", from_address: "a@b.co", to_addresses: ["c@d.co"], delivery_attempts: 1 };
    expect(diagnosisFacts({ ...base, error: "x".repeat(5000) }).error).toHaveLength(MAX_ERROR_CHARS);
    expect(diagnosisFacts({ ...base, error: "  " }).error).toBeNull();
  });

  it("rejects a model answer outside the expected shape", () => {
    expect(diagnosisSchema.safeParse({ cause: "c", fix: "f", severity: "fatal", retry: false }).success).toBe(false);
    expect(diagnosisSchema.safeParse({ cause: "c", fix: "f", severity: "permanent", retry: false }).success).toBe(true);
  });
});
