import { describe, expect, it } from "vitest";

import {
  canPaymentTransition,
  evaluatePaymentActivation,
  evaluatePaymentReversal,
  paymentWebhookSchema,
  isValidWebhookSecret,
  priceFor,
  resolvePaymentLink,
  isRailOffered,
  type StoredPaymentRequest,
} from "@/lib/payment";

const req: StoredPaymentRequest = {
  id: "11111111-1111-4111-8111-111111111111",
  userId: "u1",
  plan: "starter",
  rail: "whop",
  amount: 19,
  currency: "USD",
  status: "requested",
  providerEventId: null,
};
const event = {
  event_id: "evt_1",
  request_id: req.id,
  rail: "whop" as const,
  plan: "starter" as const,
  amount: 19,
  currency: "USD" as const,
  status: "paid" as const,
};

describe("payment prices", () => {
  it("Whop USD, Contra +$15 fee, EPS BDT at labelled 122 rate", () => {
    expect(priceFor("pack5k", "whop")).toEqual({ amount: 5, currency: "USD" });
    expect(priceFor("pack15k", "whop")).toEqual({ amount: 10, currency: "USD" });
    expect(priceFor("pack5k", "contra")).toEqual({ amount: 20, currency: "USD" });
    expect(priceFor("pack15k", "eps")).toEqual({ amount: 1220, currency: "BDT" });
    expect(priceFor("launch", "whop")).toEqual({ amount: 9, currency: "USD" });
    expect(priceFor("launch", "contra")).toEqual({ amount: 24, currency: "USD" });
    expect(priceFor("launch", "eps")).toEqual({ amount: 1098, currency: "BDT" });
    expect(priceFor("starter", "whop")).toEqual({ amount: 19, currency: "USD" });
    expect(priceFor("growth", "whop")).toEqual({ amount: 49, currency: "USD" });
    expect(priceFor("starter", "contra")).toEqual({ amount: 34, currency: "USD" });
    expect(priceFor("growth", "contra")).toEqual({ amount: 64, currency: "USD" });
    expect(priceFor("starter", "eps")).toEqual({ amount: 2318, currency: "BDT" });
    expect(priceFor("growth", "eps")).toEqual({ amount: 5978, currency: "BDT" });
  });
  it("link only from https env, else null fallback", () => {
    expect(resolvePaymentLink("whop", "starter", {})).toBeNull();
    expect(
      resolvePaymentLink("whop", "starter", { REPLAY_WHOP_STARTER_URL: "https://whop.com/x" }),
    ).toBe("https://whop.com/x");
    expect(
      resolvePaymentLink("whop", "starter", { REPLAY_WHOP_STARTER_URL: "http://x" }),
    ).toBeNull();
  });
});

describe("payment activation", () => {
  it("activates only exact paid match, duplicate no-op", () => {
    const v = evaluatePaymentActivation(req, event, new Date("2026-12-20T00:00:00Z"));
    expect(v.ok && !v.duplicate && v.periodEnd).toBe("2027-01-19T00:00:00.000Z");
    expect(
      evaluatePaymentActivation(
        { ...req, status: "activated", providerEventId: "evt_1" },
        event,
      ),
    ).toEqual({ ok: true, duplicate: true });
  });
  it("rejects amount/plan mismatch and unpaid", () => {
    expect(evaluatePaymentActivation(req, { ...event, amount: 18 }).ok).toBe(false);
    expect(evaluatePaymentActivation(req, { ...event, plan: "growth" }).ok).toBe(false);
    expect(evaluatePaymentActivation(req, { ...event, status: "failed" }).ok).toBe(false);
    expect(evaluatePaymentActivation(null, event).ok).toBe(false);
  });
  it("airexpay gated rail: USD price, env link only", () => {
    expect(priceFor("launch", "airexpay")).toEqual({ amount: 9, currency: "USD" });
    expect(priceFor("pack15k", "airexpay")).toEqual({ amount: 10, currency: "USD" });
    expect(resolvePaymentLink("airexpay", "launch", {})).toBeNull();
    expect(resolvePaymentLink("airexpay", "launch", { REPLAY_AIREXPAY_LAUNCH_URL: "https://pay.example/x" })).toBe("https://pay.example/x");
  });
  it("airexpay is offered only once its checkout link is configured", () => {
    expect(isRailOffered("airexpay", "launch", {})).toBe(false);
    expect(isRailOffered("airexpay", "launch", { REPLAY_AIREXPAY_LAUNCH_URL: "http://insecure.example" })).toBe(false);
    expect(isRailOffered("airexpay", "launch", { REPLAY_AIREXPAY_LAUNCH_URL: "https://pay.example/x" })).toBe(true);
    expect(isRailOffered("airexpay", "starter", { REPLAY_AIREXPAY_LAUNCH_URL: "https://pay.example/x" })).toBe(false);
    expect(isRailOffered("whop", "launch", {})).toBe(true);
    expect(isRailOffered("eps", "pack5k", {})).toBe(true);
  });
  it("state machine + secret", () => {
    expect(canPaymentTransition("requested", "paid")).toBe(true);
    expect(canPaymentTransition("activated", "requested")).toBe(false);
    expect(isValidWebhookSecret("abc", "abc")).toBe(true);
    expect(isValidWebhookSecret("abd", "abc")).toBe(false);
    expect(isValidWebhookSecret(null, "abc")).toBe(false);
    expect(isValidWebhookSecret("abc", undefined)).toBe(false);
  });
});

describe("refunds and disputes", () => {
  const refund = { ...event, status: "refunded" as const };
  it("accepts refund and dispute events on the webhook", () => {
    expect(paymentWebhookSchema.safeParse(refund).success).toBe(true);
    expect(paymentWebhookSchema.safeParse({ ...event, status: "disputed" }).success).toBe(true);
  });
  it("revokes what an activated payment bought, once", () => {
    expect(evaluatePaymentReversal({ ...req, status: "activated" }, refund)).toEqual({
      ok: true,
      duplicate: false,
      revoke: true,
    });
    expect(evaluatePaymentReversal({ ...req, status: "refunded" }, refund)).toEqual({
      ok: true,
      duplicate: true,
    });
  });
  it("a refunded request can never activate afterwards", () => {
    expect(evaluatePaymentReversal(req, refund)).toEqual({ ok: true, duplicate: false, revoke: false });
    expect(evaluatePaymentActivation({ ...req, status: "refunded" }, event).ok).toBe(false);
    expect(canPaymentTransition("activated", "refunded")).toBe(true);
    expect(canPaymentTransition("refunded", "requested")).toBe(false);
  });
  it("rejects a refund for another plan or an unknown request", () => {
    expect(evaluatePaymentReversal(req, { ...refund, plan: "growth" }).ok).toBe(false);
    expect(evaluatePaymentReversal(null, refund).ok).toBe(false);
  });
});
