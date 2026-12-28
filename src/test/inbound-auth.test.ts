import { describe, expect, it } from "vitest";

import { verifyInboundSignature } from "@/lib/inbound-auth.server";
import { inboundMailSchema, mailboxSendOutcome, RECEIVING_MX } from "@/lib/mailbox";

// Test-only keypair (generated for this test, used nowhere else).
const PUB = "1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2=";

async function sign(body: string, ts: string) {
  const { privateKey, publicKey } = await crypto.subtle.generateKey({ name: "Ed25519" }, true, [
    "sign",
    "verify",
  ]);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey("raw", publicKey));
  const pubB64 = btoa(String.fromCharCode(...rawPub));
  const sig = await crypto.subtle.sign(
    { name: "Ed25519" },
    privateKey,
    new TextEncoder().encode(`${ts}.${body}`),
  );
  return { pubB64, sigB64: btoa(String.fromCharCode(...new Uint8Array(sig))) };
}

describe("inbound relay auth", () => {
  it("accepts a fresh valid signature, rejects tamper + replay", async () => {
    const body = JSON.stringify({ from: "a@b.co", to: ["hello@replay.email"] });
    const now = Date.now();
    const { pubB64, sigB64 } = await sign(body, String(now));
    expect(await verifyInboundSignature(body, String(now), sigB64, pubB64, now)).toBe(true);
    expect(await verifyInboundSignature(body + "x", String(now), sigB64, pubB64, now)).toBe(false);
    expect(
      await verifyInboundSignature(body, String(now), sigB64, pubB64, now + 10 * 60_000),
    ).toBe(false);
    expect(await verifyInboundSignature(body, null, sigB64, pubB64, now)).toBe(false);
    expect(await verifyInboundSignature(body, String(now), "AAAA", PUB, now)).toBe(false);
  });
  it("schema carries cc, auth verdicts, attachment metadata", () => {
    const parsed = inboundMailSchema.parse({
      from: "a@b.co",
      to: ["hello@replay.email"],
      cc: ["c@d.co"],
      authVerdicts: { spf: "pass", dkim: "pass", dmarc: "pass" },
      attachments: [{ filename: "x.pdf", mimeType: "application/pdf", size: 123 }],
    });
    expect(parsed.cc).toEqual(["c@d.co"]);
    expect(parsed.attachments?.[0]?.filename).toBe("x.pdf");
  });
  it("send failure names the real cause, no provider internals", () => {
    const f = mailboxSendOutcome(
      "failed",
      "SES rejected the email: User 'arn:aws:iam::1:user/x' is not authorized to perform 'ses:SendEmail' on resource 'arn:aws:ses:eu-north-1:1:identity/tx.interactalk.com'",
      "tx.interactalk.com",
    );
    expect(f.ok).toBe(false);
    expect(f.error).toContain("tx.interactalk.com");
    expect(f.error).toContain("not activated");
    expect(f.error).not.toContain("arn:");
    expect(mailboxSendOutcome("sent").ok).toBe(true);
    expect(RECEIVING_MX.host).toContain("inbound-smtp");
  });
});
