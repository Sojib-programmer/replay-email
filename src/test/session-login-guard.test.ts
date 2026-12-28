import { describe, expect, it } from "vitest";

import {
  GENERIC_LOGIN_ERROR,
  loginFailureDelayMs,
  loginGate,
  normalizeLoginEmail,
  signInGate,
} from "@/lib/login-guard";
import {
  ABSOLUTE_SESSION_MS,
  IDLE_TIMEOUT_MS,
  decodeJwtClaims,
  evaluateSession,
  sessionStartMs,
} from "@/lib/session-guard";
import { TURNSTILE_LOGIN_ACTION, siteverifyVerdict } from "@/lib/turnstile";

const MIN = 60 * 1000;

describe("session guard", () => {
  const start = 1_000_000_000_000;

  it("stays ok while active and young", () => {
    expect(
      evaluateSession({ now: start + 10 * MIN, lastActivity: start + 9 * MIN, sessionStart: start }),
    ).toEqual({ state: "ok" });
  });

  it("warns inside the final 2 idle minutes with a countdown", () => {
    const verdict = evaluateSession({
      now: start + IDLE_TIMEOUT_MS - 90 * 1000,
      lastActivity: start,
      sessionStart: start,
    });
    expect(verdict).toEqual({ state: "warn", secondsLeft: 90 });
  });

  it("expires after 30 idle minutes", () => {
    expect(
      evaluateSession({ now: start + IDLE_TIMEOUT_MS, lastActivity: start, sessionStart: start }),
    ).toEqual({ state: "expired", reason: "timeout" });
  });

  it("expires at the 12-hour absolute cap even while active", () => {
    const now = start + ABSOLUTE_SESSION_MS;
    expect(evaluateSession({ now, lastActivity: now, sessionStart: start })).toEqual({
      state: "expired",
      reason: "absolute",
    });
  });

  it("decodes JWT claims and prefers auth_time over stored start", () => {
    const payload = Buffer.from(JSON.stringify({ auth_time: 1700000000, iat: 1800000000 }))
      .toString("base64url");
    const claims = decodeJwtClaims(`header.${payload}.sig`);
    expect(claims?.["auth_time"]).toBe(1700000000);
    expect(sessionStartMs(claims, { userId: "u1", start: 5 }, "u1", start)).toBe(1700000000000);
  });

  it("uses amr timestamp, then stored start for the same user only", () => {
    expect(sessionStartMs({ amr: [{ method: "password", timestamp: 1700000000 }] }, null, "u1", start)).toBe(
      1700000000000,
    );
    expect(sessionStartMs({ iat: 1800000000 }, { userId: "u1", start: 42 }, "u1", start)).toBe(42);
    expect(sessionStartMs(null, { userId: "other", start: 42 }, "u1", start)).toBe(start);
    expect(decodeJwtClaims("not-a-jwt")).toBeNull();
  });
});

describe("login guard", () => {
  const now = 1_000_000_000_000;

  it("normalizes email and keeps one generic error", () => {
    expect(normalizeLoginEmail("  User@Example.COM ")).toBe("user@example.com");
    expect(GENERIC_LOGIN_ERROR).toContain("temporarily locked");
  });

  it("requires a challenge after 2 failures, not before", () => {
    expect(loginGate({ failures: 1, lastFailureAt: now, now })).toEqual({
      allowed: true,
      challengeRequired: false,
    });
    expect(loginGate({ failures: 2, lastFailureAt: now, now })).toEqual({
      allowed: true,
      challengeRequired: true,
    });
  });

  it("locks 15 minutes after 5 failures, then releases", () => {
    expect(loginGate({ failures: 5, lastFailureAt: now, now: now + MIN })).toEqual({
      allowed: false,
      retryAfterSeconds: 14 * 60,
    });
    expect(loginGate({ failures: 5, lastFailureAt: now, now: now + 15 * MIN }).allowed).toBe(true);
  });

  it("hard-locks 60 minutes after 10 failures", () => {
    expect(loginGate({ failures: 10, lastFailureAt: now, now: now + 30 * MIN })).toEqual({
      allowed: false,
      retryAfterSeconds: 30 * 60,
    });
  });

  const none = { failures: 0, lastFailureAt: null };

  it("failures from other networks never lock the owner out", () => {
    expect(signInGate({ pair: none, ip: none, emailFailures: 1000, now })).toEqual({
      allowed: true,
      challengeRequired: true,
    });
  });

  it("locks the network that keeps failing", () => {
    const failed = (failures: number) => ({ failures, lastFailureAt: now });
    expect(signInGate({ pair: failed(5), ip: failed(5), emailFailures: 5, now }).allowed).toBe(false);
    expect(signInGate({ pair: none, ip: failed(19), emailFailures: 0, now }).allowed).toBe(true);
    expect(signInGate({ pair: none, ip: failed(20), emailFailures: 0, now }).allowed).toBe(false);
  });

  it("progressive delay 1s/2s/4s from the third failure", () => {
    expect(loginFailureDelayMs(2)).toBe(0);
    expect(loginFailureDelayMs(3)).toBe(1000);
    expect(loginFailureDelayMs(4)).toBe(2000);
    expect(loginFailureDelayMs(5)).toBe(4000);
    expect(loginFailureDelayMs(9)).toBe(4000);
  });

  it("login Turnstile tokens cannot pass the signup gate and vice versa", () => {
    expect(siteverifyVerdict({ success: true, action: TURNSTILE_LOGIN_ACTION }).ok).toBe(false);
    expect(
      siteverifyVerdict({ success: true, action: TURNSTILE_LOGIN_ACTION }, TURNSTILE_LOGIN_ACTION).ok,
    ).toBe(true);
    expect(siteverifyVerdict({ success: true, action: "signup" }, TURNSTILE_LOGIN_ACTION).ok).toBe(
      false,
    );
  });
});
