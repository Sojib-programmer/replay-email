import { describe, expect, it, vi } from "vitest";

import {
  WEBHOOK_MAX_ATTEMPTS,
  WEBHOOK_RETRY_DELAYS_MS,
  buildWebhookPayload,
  classifyWebhookOutcome,
  webhookRetryDelayMs,
} from "@/lib/webhook";
import { createWebhookDispatcher, type WebhookAttemptLog } from "@/lib/webhook-dispatch";

const hook = { id: "wh_1", url: "https://example.com/hooks", secret: "whsec_test" };
const publicDns = async () => ["93.184.216.34"];

describe("webhook retry schedule", () => {
  it("backs off 1m → 5m → 30m → 2h → 12h → 24h, then stops", () => {
    expect([...WEBHOOK_RETRY_DELAYS_MS]).toEqual([
      60_000, 300_000, 1_800_000, 7_200_000, 43_200_000, 86_400_000,
    ]);
    expect(WEBHOOK_MAX_ATTEMPTS).toBe(7);
    expect(webhookRetryDelayMs(1)).toBe(60_000);
    expect(webhookRetryDelayMs(6)).toBe(86_400_000);
    expect(webhookRetryDelayMs(7)).toBeNull();
  });

  it("classifies delivered / retry / dead", () => {
    expect(classifyWebhookOutcome(200, 1)).toBe("delivered");
    expect(classifyWebhookOutcome(204, 3)).toBe("delivered");
    expect(classifyWebhookOutcome(500, 1)).toBe("retry");
    expect(classifyWebhookOutcome(503, 6)).toBe("retry");
    expect(classifyWebhookOutcome(500, 7)).toBe("dead"); // schedule exhausted
    expect(classifyWebhookOutcome(0, 1)).toBe("retry"); // unreachable/timeout
    expect(classifyWebhookOutcome(408, 1)).toBe("retry");
    expect(classifyWebhookOutcome(429, 1)).toBe("retry");
    expect(classifyWebhookOutcome(400, 1)).toBe("dead");
    expect(classifyWebhookOutcome(404, 1)).toBe("dead");
    expect(classifyWebhookOutcome(410, 1)).toBe("dead");
    expect(classifyWebhookOutcome(302, 1)).toBe("dead"); // redirects not followed
  });

  it("payload carries event_id and is byte-stable", () => {
    const at = new Date("2026-12-12T00:00:00Z");
    const { payload, body } = buildWebhookPayload("evt_1", "email.sent", { email_id: "e1" }, at);
    expect(payload).toEqual({
      event_id: "evt_1",
      type: "email.sent",
      created_at: "2026-12-12T00:00:00.000Z",
      data: { email_id: "e1" },
    });
    expect(JSON.parse(body)).toEqual(payload);
  });
});

/** Fake scheduler: captures retries so tests fire them manually. */
function fakeSchedule(logs: WebhookAttemptLog[]) {
  const queued: { fn: () => void; delayMs: number }[] = [];
  return {
    queued,
    schedule: (fn: () => void, delayMs: number) => queued.push({ fn, delayMs }),
    async runNext() {
      const next = queued.shift();
      if (!next) throw new Error("no retry queued");
      const before = logs.length;
      next.fn();
      // The attempt logs exactly once when it settles.
      await vi.waitFor(() => expect(logs.length).toBe(before + 1));
    },
  };
}

describe("webhook dispatcher", () => {
  it("delivers once on 2xx with event_id header and signed body", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const logs: WebhookAttemptLog[] = [];
    const dispatcher = createWebhookDispatcher({
      resolveHost: publicDns,
      fetchFn: async (url, init) => {
        calls.push({ url: String(url), init: init ?? {} });
        return new Response(null, { status: 200 });
      },
      onAttempt: (log) => {
        logs.push(log);
      },
    });

    const eventId = await dispatcher.dispatch([hook], "email.sent", { email_id: "e1" });

    expect(eventId).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls).toHaveLength(1);
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["replay-event-id"]).toBe(eventId);
    expect(headers["replay-attempt"]).toBe("1");
    expect(headers["replay-signature"]).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.parse(String(calls[0]!.init.body)).event_id).toBe(eventId);
    expect(logs).toEqual([
      expect.objectContaining({ eventId, attempt: 1, status: 200, outcome: "delivered" }),
    ]);
    expect(dispatcher.pendingCount()).toBe(0);
  });

  it("retries 5xx with backoff, same event_id and body, until delivered", async () => {
    const statuses = [500, 503, 200];
    const bodies: string[] = [];
    const attempts: string[] = [];
    const logs: WebhookAttemptLog[] = [];
    const fake = fakeSchedule(logs);
    const dispatcher = createWebhookDispatcher({
      resolveHost: publicDns,
      fetchFn: async (_url, init) => {
        bodies.push(String(init?.body));
        attempts.push((init?.headers as Record<string, string>)["replay-attempt"]!);
        return new Response(null, { status: statuses.shift() ?? 200 });
      },
      schedule: fake.schedule,
      onAttempt: (log) => {
        logs.push(log);
      },
    });

    const eventId = await dispatcher.dispatch([hook], "email.delivered", { email_id: "e1" });
    expect(fake.queued.map((q) => q.delayMs)).toEqual([60_000]);
    expect(dispatcher.pendingCount()).toBe(1);

    await fake.runNext();
    expect(fake.queued.map((q) => q.delayMs)).toEqual([300_000]);

    await fake.runNext();
    expect(fake.queued).toHaveLength(0);
    expect(dispatcher.pendingCount()).toBe(0);
    expect(attempts).toEqual(["1", "2", "3"]);
    expect(new Set(bodies).size).toBe(1); // identical body every attempt
    expect(JSON.parse(bodies[0]!).event_id).toBe(eventId);
    expect(logs.map((l) => l.outcome)).toEqual(["retry", "retry", "delivered"]);
    expect(logs[0]!.nextAttemptAt).not.toBeNull();
    expect(logs[2]!.nextAttemptAt).toBeNull();
  });

  it("does not retry 4xx (except 408/429)", async () => {
    const logs: WebhookAttemptLog[] = [];
    const fake = fakeSchedule(logs);
    const dispatcher = createWebhookDispatcher({
      resolveHost: publicDns,
      fetchFn: async () => new Response(null, { status: 404 }),
      schedule: fake.schedule,
      onAttempt: (log) => {
        logs.push(log);
      },
    });
    await dispatcher.dispatch([hook], "email.sent", {});
    expect(fake.queued).toHaveLength(0);
    expect(logs[0]!.outcome).toBe("dead");
  });

  it("retries network failure and gives up after the last attempt", async () => {
    const logs: WebhookAttemptLog[] = [];
    const fake = fakeSchedule(logs);
    const dispatcher = createWebhookDispatcher({
      resolveHost: publicDns,
      fetchFn: async () => {
        throw new Error("connection refused");
      },
      schedule: fake.schedule,
      onAttempt: (log) => {
        logs.push(log);
      },
    });
    await dispatcher.dispatch([hook], "email.sent", {});
    for (let i = 0; i < WEBHOOK_MAX_ATTEMPTS - 1; i++) await fake.runNext();
    expect(logs).toHaveLength(WEBHOOK_MAX_ATTEMPTS);
    expect(logs.map((l) => l.status)).toEqual(Array(WEBHOOK_MAX_ATTEMPTS).fill(0));
    expect(logs.at(-1)?.outcome).toBe("dead");
    expect(fake.queued).toHaveLength(0);
  });

  it("drops retries to dead when the pending queue is full", async () => {
    const logs: WebhookAttemptLog[] = [];
    const fake = fakeSchedule(logs);
    const dispatcher = createWebhookDispatcher({
      resolveHost: publicDns,
      fetchFn: async () => new Response(null, { status: 500 }),
      schedule: fake.schedule,
      maxPending: 1,
      onAttempt: (log) => {
        logs.push(log);
      },
    });
    await dispatcher.dispatch([hook, { ...hook, id: "wh_2" }], "email.sent", {});
    expect(dispatcher.pendingCount()).toBe(1);
    expect(logs.map((l) => l.outcome).sort()).toEqual(["dead", "retry"]);
  });

  it("no endpoints still returns an event_id and sends nothing", async () => {
    const fetchFn = vi.fn(async () => new Response(null, { status: 200 }));
    const dispatcher = createWebhookDispatcher({ fetchFn, resolveHost: publicDns });
    const eventId = await dispatcher.dispatch([], "email.sent", {});
    expect(eventId).toMatch(/^[0-9a-f-]{36}$/);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
