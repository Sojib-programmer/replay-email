import { describe, expect, it, vi } from "vitest";

import { sendEmailSchema, webhookUrlSchema } from "@/lib/email-api";
import { assertPublicWebhookUrl, isPublicIp } from "@/lib/ssrf";
import { createWebhookDispatcher } from "@/lib/webhook-dispatch";
import { deliveryRow } from "@/lib/webhook-log";

const addr = (n: number) => Array.from({ length: n }, (_, i) => `u${i}@example.com`);
const base = { from: "hello@tx.example.com", subject: "Hi", text: "hello" };

describe("recipient cap: 50 across to+cc+bcc combined (SES rule)", () => {
  it("accepts exactly 50 combined", () => {
    const r = sendEmailSchema.safeParse({ ...base, to: addr(30), cc: addr(10), bcc: addr(10) });
    expect(r.success).toBe(true);
  });
  it("rejects 51 combined even when each field is under 50", () => {
    const r = sendEmailSchema.safeParse({ ...base, to: addr(30), cc: addr(21) });
    expect(r.success).toBe(false);
  });
  it("rejects the old 50+50+50 shape", () => {
    const r = sendEmailSchema.safeParse({ ...base, to: addr(50), cc: addr(50), bcc: addr(50) });
    expect(r.success).toBe(false);
  });
});

describe("webhook URL schema", () => {
  it("rejects credentials, localhost and internal names", () => {
    expect(webhookUrlSchema.safeParse("https://user:pass@example.com/hook").success).toBe(false);
    expect(webhookUrlSchema.safeParse("https://localhost/hook").success).toBe(false);
    expect(webhookUrlSchema.safeParse("https://app.localhost/hook").success).toBe(false);
    expect(webhookUrlSchema.safeParse("https://hooks.internal/hook").success).toBe(false);
    expect(webhookUrlSchema.safeParse("https://example.com/hook").success).toBe(true);
  });
});

describe("isPublicIp", () => {
  it("blocks private, loopback, link-local and metadata ranges", () => {
    for (const ip of [
      "10.0.0.1", "172.16.0.1", "172.31.255.255", "192.168.1.1", "127.0.0.1",
      "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255",
      "198.18.0.1", "192.0.2.1", "203.0.113.1",
      "::1", "::", "fe80::1", "fc00::1", "fd00::1", "ff02::1", "2001:db8::1",
      "::ffff:127.0.0.1", "::ffff:169.254.169.254",
    ])
      expect(isPublicIp(ip), ip).toBe(false);
  });
  it("allows public addresses", () => {
    for (const ip of ["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"])
      expect(isPublicIp(ip), ip).toBe(true);
  });
});

describe("assertPublicWebhookUrl (DNS-resolved SSRF guard)", () => {
  it("blocks a public name resolving to a private IP", async () => {
    await expect(
      assertPublicWebhookUrl("https://evil.example.com/hook", async () => ["169.254.169.254"]),
    ).rejects.toThrow(/non-public/);
  });
  it("blocks mixed public+private answers (rebinding signal)", async () => {
    await expect(
      assertPublicWebhookUrl("https://evil.example.com/hook", async () => [
        "93.184.216.34",
        "10.0.0.5",
      ]),
    ).rejects.toThrow(/non-public/);
  });
  it("fails closed on empty resolution", async () => {
    await expect(
      assertPublicWebhookUrl("https://gone.example.com/hook", async () => []),
    ).rejects.toThrow(/did not resolve/);
  });
  it("allows a public name resolving publicly", async () => {
    await expect(
      assertPublicWebhookUrl("https://example.com/hook", async () => ["93.184.216.34"]),
    ).resolves.toBeUndefined();
  });
});

describe("dispatcher SSRF behaviour", () => {
  it("never fetches a private-resolving endpoint and marks it dead", async () => {
    const fetchFn = vi.fn(async () => new Response(null, { status: 200 }));
    const logs: { outcome: string; status: number }[] = [];
    const dispatcher = createWebhookDispatcher({
      fetchFn: fetchFn as typeof fetch,
      resolveHost: async () => ["127.0.0.1"],
      onAttempt: (log) => {
        logs.push(log);
      },
    });
    await dispatcher.dispatch(
      [{ id: "wh_1", url: "https://evil.example.com/hook", secret: "whsec_test" }],
      "email.sent",
      {},
      "user_1",
    );
    expect(fetchFn).not.toHaveBeenCalled();
    expect(logs).toEqual([expect.objectContaining({ outcome: "dead", status: 0 })]);
    expect(dispatcher.pendingCount()).toBe(0);
  });
});

describe("deliveryRow payload storage", () => {
  const log = {
    eventId: "e1", webhookId: "w1", userId: "u1", type: "email.sent",
    attempt: 1, status: 500, payload: '{"event_id":"e1"}',
    nextAttemptAt: "2026-12-21T00:01:00.000Z",
  };
  it("stores payload only on retry rows", () => {
    expect(deliveryRow({ ...log, outcome: "retry" }).payload).toBe(log.payload);
    expect(deliveryRow({ ...log, outcome: "delivered", status: 200 }).payload).toBeNull();
    expect(deliveryRow({ ...log, outcome: "dead" }).payload).toBeNull();
  });
});
