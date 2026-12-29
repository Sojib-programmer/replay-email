import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  getUserById: vi.fn(),
  deliver: vi.fn(),
  updates: [] as { table: string; values: Record<string, unknown> }[],
  rows: {} as Record<string, unknown>,
  paid: false,
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const query = (table: string) => {
    const result = { data: mocks.rows[table] ?? [], error: null };
    const chain: Record<string, unknown> = {
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve),
      update: (values: Record<string, unknown>) => {
        mocks.updates.push({ table, values });
        return chain;
      },
    };
    for (const name of [
      "select",
      "eq",
      "in",
      "is",
      "lt",
      "lte",
      "order",
      "limit",
      "upsert",
      "maybeSingle",
    ])
      chain[name] = () => chain;
    return chain;
  };
  return {
    supabaseAdmin: {
      rpc: mocks.rpc,
      from: query,
      auth: { admin: { getUserById: mocks.getUserById } },
    },
  };
});
vi.mock("@/lib/delivery.server", () => ({ deliverEmail: mocks.deliver }));
vi.mock("@/lib/webhook.server", () => ({ dispatchWebhooks: async () => {} }));
vi.mock("@/lib/retention.server", () => ({ isAccountDeletionOpen: async () => false }));
vi.mock("@/lib/ses-identity.server", () => ({ sesSendingGate: async () => ({ allowed: true }) }));
vi.mock("@/lib/plan.server", () => ({ getAccountPlan: async () => null }));
vi.mock("@/lib/plan", async (original) => ({
  ...(await original<typeof import("@/lib/plan")>()),
  isPaidActive: () => mocks.paid,
  monthlyQuota: () => 1000,
}));

import { acceptEmail, applySesEvent, retryDueDeliveries } from "@/lib/email-api.server";

let health = { handed_off: 0, hard_bounces: 0, complaints: 0 };
let verdict = "recipient_cap";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updates.length = 0;
  mocks.rows = { domains: [{ name: "example.com" }] };
  mocks.paid = false;
  health = { handed_off: 0, hard_bounces: 0, complaints: 0 };
  verdict = "recipient_cap";
  mocks.getUserById.mockResolvedValue({
    data: { user: { email: "me@home.test", email_confirmed_at: "2026-01-01" } },
    error: null,
  });
  mocks.rpc.mockImplementation(async (fn: string) =>
    fn === "replay_sending_health"
      ? { data: health, error: null }
      : { data: { verdict }, error: null },
  );
});

const send = () =>
  acceptEmail(
    { userId: "u1", keyId: "k1" },
    { from: "a@example.com", to: ["stranger@other.test"], subject: "s", text: "t" },
  );

describe("free-trial outside recipient limit", () => {
  it("limits free trials to 25 outside recipients a day and delivers nothing past it", async () => {
    expect(await send()).toMatchObject({ ok: false, status: 429, name: "trial_recipient_limit" });
    expect(mocks.rpc).toHaveBeenCalledWith(
      "replay_claim_send_capped",
      expect.objectContaining({
        p_outside_cap: 25,
        p_own_email: "me@home.test",
        p_own_domains: ["example.com"],
      }),
    );
    expect(mocks.deliver).not.toHaveBeenCalled();
  });

  it("does not apply the limit to paid accounts", async () => {
    mocks.paid = true;
    verdict = "rate_limited";
    await send();
    const called = mocks.rpc.mock.calls.map(([fn]) => fn);
    expect(called).toContain("replay_claim_send");
    expect(called).not.toContain("replay_claim_send_capped");
  });
});

describe("sending pause inputs", () => {
  it("holds queued retries of a paused account", async () => {
    health = { handed_off: 40, hard_bounces: 12, complaints: 0 };
    mocks.rows["emails"] = [{ id: "e1", user_id: "u1", delivery_attempts: 0 }];
    expect(await retryDueDeliveries()).toEqual({ attempted: 0, sent: 0 });
    expect(mocks.deliver).not.toHaveBeenCalled();
  });

  it.each([
    ["complaint", "complained", "complaint"],
    ["bounce", "bounced", "hard_bounce"],
  ])("marks the email on a %s", async (kind, status, mark) => {
    mocks.rows["emails"] = { id: "e1", user_id: "u1", status: "sent" };
    await applySesEvent({
      kind,
      status,
      providerId: "p1",
      suppress: ["stranger@other.test"],
      recipients: ["stranger@other.test"],
      detail: "",
    } as Parameters<typeof applySesEvent>[0]);
    expect(mocks.updates).toContainEqual({ table: "emails", values: { reputation_event: mark } });
  });
});
