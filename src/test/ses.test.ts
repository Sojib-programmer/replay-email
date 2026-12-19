import { createSign, generateKeyPairSync } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { deliverEmail } from "@/lib/delivery.server";
import { sendEmailSchema } from "@/lib/email-api";
import {
  buildSesPayload,
  DEFAULT_SNS_TOPIC_ARN,
  isAllowedSnsTopic,
  isSesConfigured,
  isSnsUrl,
  parseSesEvent,
  sendViaSes,
  signSesRequest,
  snsCanonicalString,
  verifySnsSignature,
  type SnsMessage,
} from "@/lib/ses.server";

const input = sendEmailSchema.parse({
  from: "Acme <hello@acme.com>",
  to: ["ada@example.com"],
  cc: ["cc@example.com"],
  reply_to: "support@acme.com",
  subject: "Welcome",
  html: "<p>Hi</p>",
  text: "Hi",
});

const env = {
  AWS_REGION: "eu-north-1",
  AWS_ACCESS_KEY_ID: "AKIATEST",
  AWS_SECRET_ACCESS_KEY: "test-secret",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("ses payload + config", () => {
  it("maps Replay fields to SES v2 fields", () => {
    expect(buildSesPayload(input)).toEqual({
      FromEmailAddress: "Acme <hello@acme.com>",
      Destination: { ToAddresses: ["ada@example.com"], CcAddresses: ["cc@example.com"] },
      ReplyToAddresses: ["support@acme.com"],
      Content: {
        Simple: {
          Subject: { Data: "Welcome", Charset: "UTF-8" },
          Body: {
            Html: { Data: "<p>Hi</p>", Charset: "UTF-8" },
            Text: { Data: "Hi", Charset: "UTF-8" },
          },
        },
      },
      EmailTags: [{ Name: "replay", Value: "1" }],
    });
  });

  it("is unconfigured without all three env values or with a bad region", () => {
    expect(isSesConfigured({})).toBe(false);
    expect(isSesConfigured({ AWS_REGION: "eu-north-1", AWS_ACCESS_KEY_ID: "x" })).toBe(false);
    expect(isSesConfigured({ ...env, AWS_REGION: "not a region" })).toBe(false);
    expect(isSesConfigured(env)).toBe(true);
  });
});

describe("ses SigV4 + send", () => {
  it("signs deterministically for a fixed time", async () => {
    const body = JSON.stringify(buildSesPayload(input));
    const signed = await signSesRequest(
      {
        region: env.AWS_REGION,
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
      body,
      new Date("2026-12-10T00:00:00Z"),
    );
    expect(signed.url).toBe("https://email.eu-north-1.amazonaws.com/v2/email/outbound-emails");
    expect(signed.headers["x-amz-date"]).toBe("20261210T000000Z");
    expect(signed.headers["authorization"]).toMatch(
      /^AWS4-HMAC-SHA256 Credential=AKIATEST\/20261210\/eu-north-1\/ses\/aws4_request, SignedHeaders=content-type;host;x-amz-date, Signature=[0-9a-f]{64}$/,
    );
    const again = await signSesRequest(
      {
        region: env.AWS_REGION,
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
      body,
      new Date("2026-12-10T00:00:00Z"),
    );
    expect(again.headers["authorization"]).toBe(signed.headers["authorization"]);
  });

  it("never calls fetch when unconfigured", async () => {
    const fetchFn = vi.fn();
    await expect(sendViaSes(input, {}, fetchFn as never)).resolves.toEqual({ configured: false });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("returns the SES MessageId as provider id", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ MessageId: "ses-msg-1" }));
    await expect(sendViaSes(input, env, fetchFn as never)).resolves.toEqual({
      configured: true,
      ok: true,
      providerId: "ses-msg-1",
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("email.eu-north-1.amazonaws.com");
    expect((init.headers as Record<string, string>)["authorization"]).toContain("AKIATEST");
    expect(JSON.parse(init.body as string).FromEmailAddress).toBe("Acme <hello@acme.com>");
  });

  it("reports SES rejection (e.g. sandbox) as failure with its message", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: "Email address is not verified." }, 400),
    );
    await expect(sendViaSes(input, env, fetchFn as never)).resolves.toEqual({
      configured: true,
      ok: false,
      error: "SES rejected the email: Email address is not verified.",
    });
  });
});

describe("delivery provider selection", () => {
  it("prefers SES over Postal when both are configured", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ MessageId: "ses-1" }));
    const result = await deliverEmail(
      input,
      { ...env, POSTAL_API_URL: "https://postal.replay.email", POSTAL_SERVER_API_KEY: "k" },
      fetchFn as never,
    );
    expect(result).toEqual({ configured: true, ok: true, provider: "ses", providerId: "ses-1" });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("falls back to Postal, then to unconfigured (queued)", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ status: "success", data: { message_id: "postal-1" } }),
    );
    await expect(
      deliverEmail(
        input,
        { POSTAL_API_URL: "https://postal.replay.email", POSTAL_SERVER_API_KEY: "k" },
        fetchFn as never,
      ),
    ).resolves.toEqual({ configured: true, ok: true, provider: "postal", providerId: "postal-1" });

    await expect(deliverEmail(input, {}, vi.fn() as never)).resolves.toEqual({
      configured: false,
    });
  });
});

const snsNotification = (sesPayload: unknown): SnsMessage => ({
  Type: "Notification",
  MessageId: "sns-1",
  TopicArn: "arn:aws:sns:eu-north-1:123456789012:replay-ses",
  Message: JSON.stringify(sesPayload),
  Timestamp: "2026-12-10T00:00:00.000Z",
});

describe("sns / ses event parsing", () => {
  it("parses a permanent bounce and marks suppression", () => {
    const event = parseSesEvent(
      snsNotification({
        notificationType: "Bounce",
        mail: { messageId: "ses-msg-1" },
        bounce: {
          bounceType: "Permanent",
          bounceSubType: "General",
          bouncedRecipients: [{ emailAddress: "Ada@Example.com", diagnosticCode: "smtp; 550" }],
        },
      }),
    );
    expect(event).toMatchObject({
      kind: "bounce",
      status: "bounced",
      providerId: "ses-msg-1",
      recipients: ["ada@example.com"],
      suppress: ["ada@example.com"],
    });
  });

  it("does not suppress transient bounces; complaints suppress; delivery maps", () => {
    const transient = parseSesEvent(
      snsNotification({
        notificationType: "Bounce",
        mail: { messageId: "m1" },
        bounce: { bounceType: "Transient", bouncedRecipients: [{ emailAddress: "a@b.co" }] },
      }),
    );
    expect(transient?.suppress).toEqual([]);

    const complaint = parseSesEvent(
      snsNotification({
        eventType: "Complaint",
        mail: { messageId: "m2" },
        complaint: { complainedRecipients: [{ emailAddress: "c@d.co" }] },
      }),
    );
    expect(complaint).toMatchObject({ status: "complained", suppress: ["c@d.co"] });

    const delivery = parseSesEvent(
      snsNotification({
        notificationType: "Delivery",
        mail: { messageId: "m3" },
        delivery: { recipients: ["E@F.co"] },
      }),
    );
    expect(delivery).toMatchObject({ status: "delivered", recipients: ["e@f.co"], suppress: [] });

    expect(parseSesEvent({ Type: "SubscriptionConfirmation", Message: "{}" })).toBeNull();
    expect(parseSesEvent(snsNotification({ notificationType: "Send" }))).toBeNull();
  });

  it("only trusts SNS hosts for certs and subscriptions", () => {
    expect(isSnsUrl("https://sns.eu-north-1.amazonaws.com/cert.pem", true)).toBe(true);
    expect(isSnsUrl("https://sns.eu-north-1.amazonaws.com.evil.com/cert.pem", true)).toBe(false);
    expect(isSnsUrl("http://sns.eu-north-1.amazonaws.com/cert.pem", true)).toBe(false);
    expect(isSnsUrl("https://example.com/cert.pem", true)).toBe(false);
  });

  it("SNS TopicArn allowlist: default topic only, env overrides", () => {
    expect(isAllowedSnsTopic(DEFAULT_SNS_TOPIC_ARN, {})).toBe(true);
    expect(isAllowedSnsTopic("arn:aws:sns:eu-north-1:999999999999:other", {})).toBe(false);
    expect(isAllowedSnsTopic(undefined, {})).toBe(false);
    const env = { AWS_SNS_TOPIC_ARNS: "arn:a, arn:b" };
    expect(isAllowedSnsTopic("arn:b", env)).toBe(true);
    expect(isAllowedSnsTopic(DEFAULT_SNS_TOPIC_ARN, env)).toBe(false);
  });

  it("builds the SNS canonical string and verifies a real RSA signature", async () => {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const message: SnsMessage = {
      ...snsNotification({
        notificationType: "Delivery",
        mail: { messageId: "m" },
        delivery: { recipients: [] },
      }),
      SignatureVersion: "2",
      SigningCertURL: "https://sns.eu-north-1.amazonaws.com/cert.pem",
    };
    const canonical = snsCanonicalString(message);
    expect(canonical).toContain("Message\n");
    expect(canonical?.endsWith("Type\nNotification\n")).toBe(true);

    const signer = createSign("RSA-SHA256");
    signer.update(canonical!, "utf8");
    message.Signature = signer.sign(privateKey, "base64");

    const publicPem = publicKey.export({ type: "spki", format: "pem" }) as string;
    await expect(verifySnsSignature(message, fetch, publicPem)).resolves.toBe(true);

    const forged = { ...message, Message: '{"notificationType":"Bounce"}' };
    await expect(verifySnsSignature(forged, fetch, publicPem)).resolves.toBe(false);
  });
});
