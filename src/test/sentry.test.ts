import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildSentryEnvelope,
  captureSentryError,
  parseSampleRate,
  parseStackFrames,
  resetSentryNoiseState,
} from "../lib/sentry";
import { parseSentryDsn, scrubForSentry, scrubRoute } from "../lib/sentry-scrub";

const DSN = "https://abc123publickey@o42.ingest.us.sentry.io/987";
const okFetch = () => vi.fn(async () => new Response("{}", { status: 200 }));

beforeEach(() => resetSentryNoiseState());

describe("DSN parsing / gating", () => {
  it("parses a valid DSN into the envelope URL", () => {
    const parsed = parseSentryDsn(DSN);
    expect(parsed?.projectId).toBe("987");
    expect(parsed?.envelopeUrl).toContain(
      "https://o42.ingest.us.sentry.io/api/987/envelope/?sentry_key=abc123publickey",
    );
  });
  it("rejects missing/malformed/non-https DSNs", () => {
    for (const bad of [
      undefined,
      "",
      "not-a-url",
      "http://abc12345@host.io/1",
      "https://host.io/1",
      "https://abc12345@host.io/abc",
    ]) {
      expect(parseSentryDsn(bad)).toBeNull();
    }
  });
  it("drops a legacy DSN password instead of retaining it", () => {
    const parsed = parseSentryDsn(
      "https://abc123publickey:legacysecret@o42.ingest.us.sentry.io/987",
    );
    expect(parsed?.envelopeUrl).not.toContain("legacysecret");
  });
  it("no DSN = disabled, zero fetch calls", async () => {
    const fetchFn = okFetch();
    await expect(captureSentryError(new Error("boom"), { fetchFn })).resolves.toBe("disabled");
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe("scrubbing", () => {
  it("removes emails, secrets, JWTs, assignments and URL queries", () => {
    const out = scrubForSentry(
      "to a@b.com Bearer tok123 password=hunter2 https://replay.email/reset?token=abc " +
        "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturepart123",
    );
    expect(out).not.toMatch(/a@b\.com|tok123|hunter2|token=abc|eyJ/);
    expect(out).toContain("[email]");
  });
  it("route tag is path-only", () => {
    expect(scrubRoute("/dashboard?token=abc#x")).toBe("/dashboard");
    expect(scrubRoute("https://evil.example/x")).toBeUndefined();
    expect(scrubRoute(undefined)).toBeUndefined();
  });
});

describe("envelope", () => {
  it("builds a 3-line envelope with scrubbed exception, no user/request/breadcrumbs", () => {
    const error = new Error("failed for user@example.com with sk-livekey123");
    const body = buildSentryEnvelope(error, {
      id: "a".repeat(32),
      sentAt: new Date("2026-12-25T00:00:00Z"),
      source: "test",
      route: "/dashboard?token=abc",
      environment: "production",
    });
    const lines = body.trimEnd().split("\n");
    expect(lines).toHaveLength(3);
    const event = JSON.parse(lines[2] ?? "{}");
    expect(event.event_id).toBe("a".repeat(32));
    expect(event.exception.values[0].value).toBe("failed for [email] with [secret]");
    expect(event.tags).toEqual({ source: "test", route: "/dashboard" });
    expect(event.user).toBeUndefined();
    expect(event.request).toBeUndefined();
    expect(event.breadcrumbs).toBeUndefined();
    expect(JSON.parse(lines[1] ?? "{}")).toMatchObject({ type: "event" });
  });
  it("never stringifies arbitrary thrown objects (email bodies stay out)", () => {
    const body = buildSentryEnvelope(
      { body: "secret email body", to: "victim@example.com" },
      { id: "b".repeat(32), sentAt: new Date() },
    );
    expect(body).not.toContain("secret email body");
    expect(body).not.toContain("victim@example.com");
  });
  it("parses stack frames oldest-first with scrubbed filenames", () => {
    const frames = parseStackFrames(
      "Error: x\n    at inner (https://replay.email/assets/app.js?token=abc:10:5)\n    at outer (/src/server.ts:20:1)",
    );
    expect(frames.map((f) => f.function)).toEqual(["outer", "inner"]);
    expect(frames[1]?.filename).not.toContain("token=abc");
  });
});

describe("capture: sampling, dedupe, cap, failure", () => {
  it("sends via fetch with auth header when DSN set", async () => {
    const fetchFn = okFetch();
    await expect(
      captureSentryError(new Error("boom"), { dsn: DSN, fetchFn, random: () => 0.5 }),
    ).resolves.toBe("sent");
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/api/987/envelope/");
    expect((init.headers as Record<string, string>)["x-sentry-auth"]).toContain(
      "sentry_key=abc123publickey",
    );
  });
  it("sampleRate 0 drops everything; parseSampleRate clamps garbage to 1", async () => {
    const fetchFn = okFetch();
    await expect(
      captureSentryError(new Error("boom"), {
        dsn: DSN,
        fetchFn,
        sampleRate: 0,
        random: () => 0.5,
      }),
    ).resolves.toBe("sampled-out");
    expect(fetchFn).not.toHaveBeenCalled();
    expect(parseSampleRate(undefined)).toBe(1);
    expect(parseSampleRate("0.1")).toBe(0.1);
    expect(parseSampleRate("9")).toBe(1);
    expect(parseSampleRate("junk")).toBe(1);
  });
  it("dedupes identical fingerprints inside 60s, allows after", async () => {
    const fetchFn = okFetch();
    let now = 1_000_000;
    const opts = { dsn: DSN, fetchFn, now: () => now, random: () => 0.5 };
    await expect(captureSentryError(new Error("same 123"), opts)).resolves.toBe("sent");
    await expect(captureSentryError(new Error("same 456"), opts)).resolves.toBe("deduped");
    now += 61_000;
    await expect(captureSentryError(new Error("same 789"), opts)).resolves.toBe("sent");
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
  it("caps at 50 events per rolling hour", async () => {
    const fetchFn = okFetch();
    const opts = { dsn: DSN, fetchFn, now: () => 2_000_000, random: () => 0.5 };
    for (let i = 0; i < 50; i++) {
      // Distinct messages (letters, since digits normalise away).
      await captureSentryError(
        new Error(`err-${String.fromCharCode(97 + (i % 26))}${"x".repeat(i)}`),
        opts,
      );
    }
    await expect(captureSentryError(new Error("one too many"), opts)).resolves.toBe("capped");
    expect(fetchFn).toHaveBeenCalledTimes(50);
  });
  it("fetch failure resolves 'failed', never throws", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("network down");
    });
    await expect(captureSentryError(new Error("boom"), { dsn: DSN, fetchFn })).resolves.toBe(
      "failed",
    );
    const fetch500 = vi.fn(async () => new Response("no", { status: 500 }));
    resetSentryNoiseState();
    await expect(
      captureSentryError(new Error("boom2"), { dsn: DSN, fetchFn: fetch500 }),
    ).resolves.toBe("failed");
  });
});
