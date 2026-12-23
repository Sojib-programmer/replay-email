import { describe, expect, it } from "vitest";

import {
  confirmedAccountEmail,
  TRIAL_EMAIL_LIMIT,
  buildComposeEmail,
  composeEmailSchema,
  domainNameSchema,
  generateApiKey,
  hashApiKey,
  idempotencyKeySchema,
  isRateLimited,
  isSenderAllowed,
  isWithinTrialLimit,
  parseComposeRecipients,
  recipientCount,
  suppressedRecipients,
  sendEmailSchema,
  signWebhook,
  webhookEventsSchema,
  webhookUrlSchema,
} from "@/lib/email-api";

const base = {
  from: "Acme <hello@acme.com>",
  to: "user@example.com",
  subject: "Hi",
  text: "Hello",
};

describe("send payload", () => {
  it("accepts a single recipient and normalises it to a list", () => {
    expect(sendEmailSchema.parse(base).to).toEqual(["user@example.com"]);
  });

  it("requires html or text", () => {
    const { text: _text, ...noBody } = base;
    expect(sendEmailSchema.safeParse(noBody).success).toBe(false);
    expect(sendEmailSchema.safeParse({ ...noBody, html: "<p>Hi</p>" }).success).toBe(true);
  });

  it("allows at most 50 recipients", () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => `u${i}@example.com`);
    expect(sendEmailSchema.safeParse({ ...base, to: many(50) }).success).toBe(true);
    expect(sendEmailSchema.safeParse({ ...base, to: many(51) }).success).toBe(false);
  });

  it("rejects malformed addresses", () => {
    expect(sendEmailSchema.safeParse({ ...base, from: "not-an-address" }).success).toBe(false);
  });
});

describe("sender domain rule", () => {
  it("allows only senders on a verified domain, matched exactly", () => {
    expect(isSenderAllowed("Acme <hello@acme.com>", ["acme.com"])).toBe(true);
    expect(isSenderAllowed("hello@mail.acme.com", ["acme.com"])).toBe(false);
    expect(isSenderAllowed("hello@acme.com", [])).toBe(false);
  });
});

describe("trial limit", () => {
  it("allows up to 200 emails total per customer, then rejects", () => {
    expect(TRIAL_EMAIL_LIMIT).toBe(200);
    expect(isWithinTrialLimit(0)).toBe(true);
    expect(isWithinTrialLimit(199)).toBe(true);
    expect(isWithinTrialLimit(199, 1)).toBe(true);
    expect(isWithinTrialLimit(199, 2)).toBe(false);
    expect(isWithinTrialLimit(200)).toBe(false);
    expect(isWithinTrialLimit(201)).toBe(false);
  });
});

describe("dashboard input", () => {
  it("accepts only bare domain names", () => {
    expect(domainNameSchema.parse(" Mail.Example.com ")).toBe("mail.example.com");
    expect(domainNameSchema.safeParse("https://example.com").success).toBe(false);
  });

  it("accepts only public https webhook URLs", () => {
    expect(webhookUrlSchema.safeParse("https://example.com/hooks").success).toBe(true);
    expect(webhookUrlSchema.safeParse("http://example.com/hooks").success).toBe(false);
    expect(webhookUrlSchema.safeParse("https://127.0.0.1/hooks").success).toBe(false);
    expect(webhookUrlSchema.safeParse("https://localhost/hooks").success).toBe(false);
  });
});

describe("keys and signatures", () => {
  it("generates distinct prefixed keys with a stable hash", async () => {
    const a = generateApiKey();
    expect(a.startsWith("rp_")).toBe(true);
    expect(a).not.toBe(generateApiKey());
    expect(await hashApiKey(a)).toBe(await hashApiKey(a));
    expect(await hashApiKey(a)).not.toContain(a);
  });

  it("signs the timestamp and body with HMAC-SHA256", async () => {
    // Known answer for HMAC-SHA256("key", "1.body"), computed independently.
    expect(await signWebhook("key", 1, "body")).toBe(
      "91b5374b153842ad05b2c4eab9349b8321b14703165bd3fb8b034dfb8be98ae5",
    );
    expect(await signWebhook("key", 1, "body")).not.toBe(await signWebhook("key", 2, "body"));
    expect(await signWebhook("key", 1, "body")).not.toBe(await signWebhook("other", 1, "body"));
  });
});

describe("hardening", () => {
  it("counts to+cc+bcc recipients", () => {
    expect(recipientCount({ to: ["a@x.co"], cc: ["b@x.co", "c@x.co"], bcc: ["d@x.co"] })).toBe(4);
  });
  it("finds suppressed recipients case-insensitively", () => {
    expect(suppressedRecipients({ to: ["A@x.co"], cc: ["b@x.co"] }, ["a@X.co"])).toEqual([
      "a@x.co",
    ]);
  });
  it("rate limits at 30 sends per minute", () => {
    const now = 1_000_000;
    expect(isRateLimited(Array(29).fill(now - 1000), now)).toBe(false);
    expect(isRateLimited(Array(30).fill(now - 1000), now)).toBe(true);
    expect(isRateLimited(Array(30).fill(now - 61_000), now)).toBe(false);
  });
  it("validates idempotency keys and webhook event selection", () => {
    expect(idempotencyKeySchema.safeParse("order-123").success).toBe(true);
    expect(idempotencyKeySchema.safeParse("").success).toBe(false);
    expect(
      webhookEventsSchema.parse([
        "email.delivered",
        "email.bounced",
        "email.complained",
        "email.delivered",
      ]),
    ).toEqual(["email.delivered", "email.bounced", "email.complained"]);
    expect(webhookEventsSchema.safeParse([]).success).toBe(false);
    expect(webhookEventsSchema.safeParse(["email.opened"]).success).toBe(false);
  });
});

describe("dashboard compose", () => {
  it("parses, lower-cases and dedupes typed recipients", () => {
    expect(parseComposeRecipients("A@x.co, b@y.co; a@X.co\nc@z.co")).toEqual([
      "a@x.co",
      "b@y.co",
      "c@z.co",
    ]);
  });
  it("validates to/subject/text and builds hello@ verified-domain send", () => {
    const parsed = composeEmailSchema.parse({
      to: "Person <person@example.com>, other@example.com",
      subject: " Hello ",
      text: " Body ",
    });
    expect(parsed).toEqual({
      fromLocal: "hello",
      to: ["person@example.com", "other@example.com"],
      subject: "Hello",
      text: "Body",
    });
    expect(buildComposeEmail("tx.example.com", parsed)).toEqual({
      from: "hello@tx.example.com",
      to: ["person@example.com", "other@example.com"],
      subject: "Hello",
      text: "Body",
    });
    // Built payload passes the same schema acceptEmail callers use.
    expect(sendEmailSchema.safeParse(buildComposeEmail("tx.example.com", parsed)).success).toBe(
      true,
    );
  });
  it("allows enquiry/support locals, rejects free-form locals", () => {
    for (const fromLocal of ["enquiry", "support"] as const) {
      const parsed = composeEmailSchema.parse({
        fromLocal,
        to: "a@x.co",
        subject: "Hi",
        text: "x",
      });
      expect(buildComposeEmail("tx.cyber.bd", parsed).from).toBe(`${fromLocal}@tx.cyber.bd`);
    }
    for (const fromLocal of ["admin", "ceo", "hello@evil.com", ""]) {
      expect(
        composeEmailSchema.safeParse({ fromLocal, to: "a@x.co", subject: "Hi", text: "x" })
          .success,
      ).toBe(false);
    }
  });
  it("rejects invalid recipient, empty subject and empty message", () => {
    expect(
      composeEmailSchema.safeParse({ to: "not-an-email", subject: "Hi", text: "x" }).success,
    ).toBe(false);
    expect(
      composeEmailSchema.safeParse({ to: "a@x.co, bad", subject: "Hi", text: "x" }).success,
    ).toBe(false);
    expect(composeEmailSchema.safeParse({ to: "a@x.co", subject: " ", text: "x" }).success).toBe(
      false,
    );
    expect(composeEmailSchema.safeParse({ to: "a@x.co", subject: "Hi", text: " " }).success).toBe(
      false,
    );
  });
  it("adds no Replay footer to brand/customer email bodies", () => {
    const parsed = sendEmailSchema.parse({
      from: "hello@tx.example.com",
      to: "a@x.co",
      subject: "Hi",
      html: "<html><body><p>Hello</p></body></html>",
      text: "Hello",
    });
    expect(parsed.html).toBe("<html><body><p>Hello</p></body></html>");
    expect(parsed.text).toBe("Hello");
  });
});

describe("test email recipient", () => {
  it("is the account address only when it is confirmed", () => {
    expect(
      confirmedAccountEmail({ email: "me@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" }),
    ).toBe("me@example.com");
    expect(confirmedAccountEmail({ email: "victim@example.com", email_confirmed_at: null })).toBeNull();
    expect(confirmedAccountEmail({ email: "victim@example.com" })).toBeNull();
    expect(confirmedAccountEmail(null)).toBeNull();
  });
});
