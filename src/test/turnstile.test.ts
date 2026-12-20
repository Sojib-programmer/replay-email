import { describe, expect, it, vi } from "vitest";

import {
  DEFAULT_TURNSTILE_SITE_KEY,
  siteverifyVerdict,
  turnstileActiveOn,
  turnstileSiteKey,
} from "@/lib/turnstile";
import { isTurnstileConfigured, verifyTurnstileToken } from "@/lib/turnstile.server";

const env = { TURNSTILE_SECRET_KEY: "test-secret" };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("turnstile sitekey + hostname gate", () => {
  it("defaults to the public production sitekey", () => {
    expect(turnstileSiteKey(undefined)).toBe(DEFAULT_TURNSTILE_SITE_KEY);
  });

  it("env override wins, empty env disables", () => {
    expect(turnstileSiteKey(" 0xOTHER ")).toBe("0xOTHER");
    expect(turnstileSiteKey("")).toBe("");
  });

  it("active only on registered hostnames with a sitekey", () => {
    expect(turnstileActiveOn("replay.email", DEFAULT_TURNSTILE_SITE_KEY)).toBe(true);
    expect(turnstileActiveOn("www.replay.email", DEFAULT_TURNSTILE_SITE_KEY)).toBe(true);
    expect(turnstileActiveOn("localhost", DEFAULT_TURNSTILE_SITE_KEY)).toBe(false);
    expect(turnstileActiveOn("preview.example.com", DEFAULT_TURNSTILE_SITE_KEY)).toBe(false);
    expect(turnstileActiveOn("replay.email", "")).toBe(false);
  });
});

describe("siteverify verdict", () => {
  it("accepts success with signup action", () => {
    expect(siteverifyVerdict({ success: true, action: "signup" })).toEqual({
      ok: true,
      errorCodes: [],
    });
  });

  it("rejects failure and wrong action", () => {
    expect(
      siteverifyVerdict({ success: false, "error-codes": ["invalid-input-response"] }).ok,
    ).toBe(false);
    expect(siteverifyVerdict({ success: true, action: "login" })).toEqual({
      ok: false,
      errorCodes: ["action-mismatch"],
    });
  });
});

describe("turnstile server verification", () => {
  it("unconfigured (pre-ferry) allows signup and never calls fetch", async () => {
    const fetchFn = vi.fn();
    expect(isTurnstileConfigured({})).toBe(false);
    await expect(verifyTurnstileToken(undefined, {}, fetchFn)).resolves.toEqual({
      configured: false,
      ok: true,
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("configured + missing token fails closed without fetch", async () => {
    const fetchFn = vi.fn();
    await expect(verifyTurnstileToken(undefined, env, fetchFn)).resolves.toEqual({
      configured: true,
      ok: false,
      errorCodes: ["missing-input-response"],
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("configured + valid token passes and posts secret+response form-encoded", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ success: true, action: "signup" }));
    await expect(verifyTurnstileToken("tok123", env, fetchFn)).resolves.toEqual({
      configured: true,
      ok: true,
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(String(init.body)).toContain("response=tok123");
  });

  it("configured + rejected/expired token fails with error codes", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ success: false, "error-codes": ["timeout-or-duplicate"] }),
    );
    await expect(verifyTurnstileToken("old", env, fetchFn)).resolves.toEqual({
      configured: true,
      ok: false,
      errorCodes: ["timeout-or-duplicate"],
    });
  });

  it("configured + siteverify unreachable or non-JSON fails closed", async () => {
    const down = vi.fn(async () => {
      throw new Error("network");
    });
    await expect(verifyTurnstileToken("tok", env, down)).resolves.toMatchObject({
      ok: false,
      errorCodes: ["siteverify-unreachable"],
    });
    const garbage = vi.fn(async () => new Response("nope", { status: 502 }));
    await expect(verifyTurnstileToken("tok", env, garbage)).resolves.toMatchObject({
      ok: false,
      errorCodes: ["siteverify-non-json"],
    });
  });
});
