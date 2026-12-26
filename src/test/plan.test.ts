import { describe, expect, it } from "vitest";

import {
  classifyCouponDbError,
  couponCodeSchema,
  evaluateRedemption,
  isPaidActive,
  isWithinMonthlyQuota,
  monthlyQuota,
  rateLimitForPlan,
  quotaWindow,
  type Coupon,
  type RedeemContext,
} from "@/lib/plan";

const now = new Date("2026-12-12T00:00:00Z");
const coupon: Coupon = {
  plan: "starter",
  percentOff: 100,
  durationDays: 30,
  maxRedemptions: 100,
  redeemedCount: 0,
  expiresAt: null,
  active: true,
};
const ctx: RedeemContext = {
  accountAlreadyRedeemed: false,
  domainAlreadyRedeemed: false,
  verifiedDomains: ["tx.example.com"],
  currentPlan: null,
};

describe("paid exemption", () => {
  it("trial/null/expired/cancelled are not exempt", () => {
    expect(isPaidActive(null, now)).toBe(false);
    expect(isPaidActive({ plan: "trial", status: "active", currentPeriodEnd: null }, now)).toBe(
      false,
    );
    expect(
      isPaidActive(
        { plan: "starter", status: "active", currentPeriodEnd: "2026-12-01T00:00:00Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isPaidActive({ plan: "starter", status: "cancelled", currentPeriodEnd: null }, now),
    ).toBe(false);
  });
  it("active paid inside period (or no expiry) is exempt with plan quota", () => {
    const starter = {
      plan: "starter" as const,
      status: "active" as const,
      currentPeriodEnd: "2027-01-11T00:00:00Z",
    };
    expect(isPaidActive(starter, now)).toBe(true);
    expect(monthlyQuota(starter, now)).toBe(50_000);
    expect(monthlyQuota({ plan: "launch", status: "active", currentPeriodEnd: null }, now)).toBe(10_000);
    expect(monthlyQuota(null, now)).toBe(200);
  });
  it("rate limit is tiered by active plan, trial cap otherwise", () => {
    const active = (plan: "launch" | "starter" | "growth") => ({
      plan,
      status: "active" as const,
      currentPeriodEnd: null,
    });
    expect(rateLimitForPlan(null, now)).toBe(30);
    expect(rateLimitForPlan(active("launch"), now)).toBe(120);
    expect(rateLimitForPlan(active("starter"), now)).toBe(300);
    expect(rateLimitForPlan(active("growth"), now)).toBe(600);
    expect(
      rateLimitForPlan({ plan: "growth", status: "expired", currentPeriodEnd: null }, now),
    ).toBe(30);
  });
  it("monthly quota window is UTC calendar month; hard cap at quota", () => {
    expect(quotaWindow(new Date("2026-12-19T20:15:00Z"))).toEqual({
      start: "2026-12-01T00:00:00.000Z",
      end: "2027-01-01T00:00:00.000Z",
    });
    expect(isWithinMonthlyQuota(49_999, 1, 50_000)).toBe(true);
    expect(isWithinMonthlyQuota(50_000, 1, 50_000)).toBe(false);
    expect(isWithinMonthlyQuota(49_990, 50, 50_000)).toBe(false);
  });
});

describe("coupon redemption", () => {
  it("valid 100% coupon activates Starter for 30 days", () => {
    const v = evaluateRedemption(coupon, ctx, now);
    expect(v).toEqual({ ok: true, plan: "starter", periodEnd: "2027-01-11T00:00:00.000Z" });
  });
  it("rejects invalid, inactive and expired coupons", () => {
    expect(evaluateRedemption(null, ctx, now)).toMatchObject({ ok: false, name: "coupon_invalid" });
    expect(evaluateRedemption({ ...coupon, active: false }, ctx, now)).toMatchObject({
      name: "coupon_invalid",
    });
    expect(
      evaluateRedemption({ ...coupon, expiresAt: "2026-12-01T00:00:00Z" }, ctx, now),
    ).toMatchObject({ name: "coupon_expired" });
  });
  it("abuse: verified domain required, one per account, one per domain", () => {
    expect(evaluateRedemption(coupon, { ...ctx, verifiedDomains: [] }, now)).toMatchObject({
      name: "domain_required",
    });
    expect(evaluateRedemption(coupon, { ...ctx, accountAlreadyRedeemed: true }, now)).toMatchObject(
      {
        name: "coupon_already_redeemed",
      },
    );
    expect(evaluateRedemption(coupon, { ...ctx, domainAlreadyRedeemed: true }, now)).toMatchObject({
      name: "coupon_domain_used",
    });
  });
  it("abuse: global cap and already-paid accounts rejected", () => {
    expect(evaluateRedemption({ ...coupon, redeemedCount: 100 }, ctx, now)).toMatchObject({
      name: "coupon_exhausted",
    });
    expect(
      evaluateRedemption(
        coupon,
        { ...ctx, currentPlan: { plan: "growth", status: "active", currentPeriodEnd: null } },
        now,
      ),
    ).toMatchObject({ name: "already_paid" });
  });
  it("classifies DB errors so a missing migration is diagnosable", () => {
    // Live 14 Dec 2026 failure mode: coupons table did not exist.
    expect(
      classifyCouponDbError({
        code: "PGRST205",
        message: "Could not find the table 'public.coupons' in the schema cache",
      }),
    ).toBe("migration_missing");
    expect(classifyCouponDbError({ code: "42P01", message: "relation does not exist" })).toBe(
      "migration_missing",
    );
    expect(classifyCouponDbError({ code: "42501", message: "permission denied" })).toBe(
      "permission",
    );
    expect(classifyCouponDbError({ message: "network" })).toBe("unknown");
    expect(classifyCouponDbError(null)).toBe("unknown");
  });
  it("code schema normalizes case/space and rejects junk", () => {
    expect(couponCodeSchema.parse("  EWSRDTFYG ")).toBe("ewsrdtfyg");
    expect(couponCodeSchema.safeParse("ab").success).toBe(false);
    expect(couponCodeSchema.safeParse("a b c d").success).toBe(false);
  });
});

import { STARTUP_PILOT, startupCohortSesCeilingUsd, startupPilotEligible, withinStartupCaps } from "@/lib/plan";
describe("startup pilot guard", () => {
  it("caps cohort, KYC, domain, daily and monthly", () => {
    expect(STARTUP_PILOT).toMatchObject({ monthlyQuota: 5000, dailyCap: 150, cohortCap: 50 });
    expect(startupCohortSesCeilingUsd()).toBe(25);
    expect(startupPilotEligible({ cohortUsed: 49, verifiedDomains: 1, kycApproved: true }).ok).toBe(true);
    expect(startupPilotEligible({ cohortUsed: 50, verifiedDomains: 1, kycApproved: true }).name).toBe("cohort_full");
    expect(startupPilotEligible({ cohortUsed: 0, verifiedDomains: 0, kycApproved: true }).name).toBe("domain_required");
    expect(startupPilotEligible({ cohortUsed: 0, verifiedDomains: 1, kycApproved: false }).name).toBe("kyc_required");
    expect(withinStartupCaps(149, 4999, 1)).toBe(true);
    expect(withinStartupCaps(150, 100, 1)).toBe(false);
    expect(withinStartupCaps(0, 5000, 1)).toBe(false);
  });
});

import { CREDIT_PACKS, creditBalance, creditsNeeded } from "@/lib/plan";
describe("credit packs", () => {
  it("$5/5k and $10/15k, 12-month expiry, consumed beyond quota only", () => {
    expect(CREDIT_PACKS.pack5k).toMatchObject({ usd: 5, credits: 5000, expiryDays: 365 });
    expect(CREDIT_PACKS.pack15k).toMatchObject({ usd: 10, credits: 15000, expiryDays: 365 });
    expect(creditsNeeded(9000, 500, 10000)).toBe(0);
    expect(creditsNeeded(9900, 500, 10000)).toBe(400);
    const now = new Date("2026-12-21T00:00:00Z");
    expect(creditBalance([
      { remaining: 100, expiresAt: "2027-12-21T00:00:00Z" },
      { remaining: 50, expiresAt: "2026-01-01T00:00:00Z" },
    ], now)).toBe(100);
  });
});
