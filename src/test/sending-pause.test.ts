import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), deliver: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: mocks.rpc, from: mocks.from },
}));
vi.mock("@/lib/delivery.server", () => ({ deliverEmail: mocks.deliver }));
vi.mock("@/lib/retention.server", () => ({ isAccountDeletionOpen: async () => false }));

import { acceptEmail } from "@/lib/email-api.server";

const send = () =>
  acceptEmail(
    { userId: "u1", keyId: "k1" },
    { from: "a@example.com", to: ["b@example.com"], subject: "s", text: "t" },
  );

describe("acceptEmail sending pause", () => {
  beforeEach(() => vi.clearAllMocks());
  it("refuses a paused account before anything is stored or delivered", async () => {
    mocks.rpc.mockResolvedValue({
      data: { handed_off: 40, hard_bounces: 12, complaints: 0 },
      error: null,
    });
    expect(await send()).toMatchObject({ ok: false, status: 403, name: "sending_paused" });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.deliver).not.toHaveBeenCalled();
  });
  it("sends nothing when sending health cannot be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "down" } });
    expect(await send()).toMatchObject({ ok: false, status: 500 });
    expect(mocks.deliver).not.toHaveBeenCalled();
  });
});
