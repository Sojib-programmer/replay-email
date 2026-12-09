import { describe, expect, it, vi } from "vitest";

import { sendEmailSchema } from "@/lib/email-api";
import { buildPostalPayload, isPostalConfigured, sendViaPostal } from "@/lib/postal.server";

const input = sendEmailSchema.parse({
  from: "Acme <hello@acme.com>",
  to: ["ada@example.com"],
  cc: ["cc@example.com"],
  reply_to: "support@acme.com",
  subject: "Welcome",
  html: "<p>Hi</p>",
  text: "Hi",
});

const env = { POSTAL_API_URL: "https://postal.replay.email/", POSTAL_SERVER_API_KEY: "test-key" };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("postal payload", () => {
  it("maps Replay fields to Postal fields", () => {
    expect(buildPostalPayload(input)).toEqual({
      to: ["ada@example.com"],
      cc: ["cc@example.com"],
      from: "Acme <hello@acme.com>",
      reply_to: "support@acme.com",
      subject: "Welcome",
      html_body: "<p>Hi</p>",
      plain_body: "Hi",
      tag: "replay",
    });
  });

  it("omits empty optional fields", () => {
    const minimal = sendEmailSchema.parse({
      from: "a@acme.com",
      to: "b@example.com",
      subject: "S",
      text: "T",
    });
    expect(buildPostalPayload(minimal)).toEqual({
      to: ["b@example.com"],
      from: "a@acme.com",
      subject: "S",
      plain_body: "T",
      tag: "replay",
    });
  });
});

describe("postal send", () => {
  it("is unconfigured without both env values and never calls fetch", async () => {
    const fetchFn = vi.fn();
    expect(isPostalConfigured({})).toBe(false);
    expect(isPostalConfigured({ POSTAL_API_URL: "https://postal.replay.email" })).toBe(false);
    await expect(sendViaPostal(input, {}, fetchFn as never)).resolves.toEqual({
      configured: false,
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("posts to /api/v1/send/message with the server API key and returns provider id", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        status: "success",
        data: { message_id: "msg-1", messages: { "ada@example.com": { id: 42, token: "t" } } },
      }),
    );
    await expect(sendViaPostal(input, env, fetchFn as never)).resolves.toEqual({
      configured: true,
      ok: true,
      providerId: "msg-1",
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://postal.replay.email/api/v1/send/message");
    expect((init.headers as Record<string, string>)["x-server-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body as string).plain_body).toBe("Hi");
  });

  it("reports Postal error status as failure with its message", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ status: "error", data: { code: "AccessDenied", message: "Invalid API key" } }),
    );
    await expect(sendViaPostal(input, env, fetchFn as never)).resolves.toEqual({
      configured: true,
      ok: false,
      error: "Postal rejected the email: Invalid API key",
    });
  });

  it("reports unreachable Postal as failure, not sent", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    });
    const result = await sendViaPostal(input, env, fetchFn as never);
    expect(result).toMatchObject({ configured: true, ok: false });
    if (result.configured && !result.ok) expect(result.error).toContain("Postal unreachable");
  });
});
