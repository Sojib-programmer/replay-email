import { z } from "zod";

/** Paid-plan state + coupon rules. Pure functions only; I/O in plan.server.ts.
 *  Tables ship via docs/plan-coupon-migration.sql (idempotent; apply via
 *  Lovable, then verify rows exist — 14 Dec 2026 live check: tables missing,
 *  which is why billing said "not available"). */

/** Why a coupon DB call failed, for server logs (never shown raw to users).
 *  PostgREST PGRST205 / PG 42P01 = table missing (migration not applied);
 *  42501 = grant/RLS permission; anything else stays unknown. */
export function classifyCouponDbError(
  error: { code?: string; message?: string } | null | undefined,
): "migration_missing" | "permission" | "unknown" {
  if (!error) return "unknown";
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();
  if (code === "PGRST205" || code === "42P01" || message.includes("could not find the table"))
    return "migration_missing";
  if (code === "42501" || message.includes("permission denied")) return "permission";
  return "unknown";
}

export const PLANS = {
  trial: { monthlyQuota: 200, label: "Free trial", ratePerMinute: 30 },
  launch: { monthlyQuota: 10_000, label: "Launch", ratePerMinute: 120 },
  starter: { monthlyQuota: 50_000, label: "Managed Starter", ratePerMinute: 300 },
  // 600/min = 10/sec, deliberately under the shared SES account ceiling
  // (14/sec): a higher per-account cap would promise throughput the
  // provider account cannot sustain for everyone at once.
  growth: { monthlyQuota: 200_000, label: "Managed Growth", ratePerMinute: 600 },
} as const;
export type PlanId = keyof typeof PLANS;

export type AccountPlan = {
  plan: PlanId;
  status: "active" | "expired" | "cancelled";
  currentPeriodEnd: string | null; // ISO; null = no expiry (manual grant)
};

/** Paid exemption: active paid plan inside its period skips the 200 trial cap. */
export function isPaidActive(plan: AccountPlan | null, now = new Date()): boolean {
  if (!plan || plan.plan === "trial" || plan.status !== "active") return false;
  return plan.currentPeriodEnd === null || new Date(plan.currentPeriodEnd) > now;
}

export function monthlyQuota(plan: AccountPlan | null, now = new Date()): number {
  return isPaidActive(plan, now) ? PLANS[plan!.plan].monthlyQuota : PLANS.trial.monthlyQuota;
}

/** Per-account send rate cap (sends/minute), tiered by active plan.
 * Expired/cancelled/trial accounts fall back to the trial cap. Enforced
 * atomically in Postgres via replay_claim_send's p_rate_max. */
export function rateLimitForPlan(plan: AccountPlan | null, now = new Date()): number {
  return isPaidActive(plan, now) ? PLANS[plan!.plan].ratePerMinute : PLANS.trial.ratePerMinute;
}

/** UTC calendar-month window [start, end) for paid monthly quota counting. */
export function quotaWindow(now = new Date()): { start: string; end: string } {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
}

/** Hard cap until overage billing exists: used + new must not exceed quota. */
export function isWithinMonthlyQuota(used: number, adding: number, quota: number): boolean {
  return used >= 0 && adding > 0 && used + adding <= quota;
}

/** Coupon codes: 4–64 chars, letters/digits/dash, case-insensitive. */
export const couponCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{3,63}$/, "Enter a valid coupon code");

export type Coupon = {
  plan: Exclude<PlanId, "trial">;
  percentOff: number; // 100 = free activation, no card
  durationDays: number;
  maxRedemptions: number | null;
  redeemedCount: number;
  expiresAt: string | null;
  active: boolean;
};

export type RedeemContext = {
  /** Account already redeemed any coupon (one per account). */
  accountAlreadyRedeemed: boolean;
  /** A verified domain of this account already redeemed (one per domain). */
  domainAlreadyRedeemed: boolean;
  /** Verified domains owned by the account; coupon needs at least one. */
  verifiedDomains: readonly string[];
  currentPlan: AccountPlan | null;
};

export type RedeemVerdict =
  | { ok: true; plan: Coupon["plan"]; periodEnd: string }
  | { ok: false; name: string; message: string };

/** Abuse limits, in order: live coupon → verified domain → one per account →
 *  one per domain → global cap → not already paid. */
export function evaluateRedemption(
  coupon: Coupon | null,
  ctx: RedeemContext,
  now = new Date(),
): RedeemVerdict {
  if (!coupon || !coupon.active)
    return { ok: false, name: "coupon_invalid", message: "That coupon code is not valid." };
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now)
    return { ok: false, name: "coupon_expired", message: "That coupon has expired." };
  if (!ctx.verifiedDomains.length)
    return {
      ok: false,
      name: "domain_required",
      message: "Verify a sending domain first, then redeem.",
    };
  if (ctx.accountAlreadyRedeemed)
    return {
      ok: false,
      name: "coupon_already_redeemed",
      message: "This account has already redeemed a coupon.",
    };
  if (ctx.domainAlreadyRedeemed)
    return {
      ok: false,
      name: "coupon_domain_used",
      message: "A coupon was already redeemed for this domain.",
    };
  if (coupon.maxRedemptions !== null && coupon.redeemedCount >= coupon.maxRedemptions)
    return { ok: false, name: "coupon_exhausted", message: "That coupon is fully redeemed." };
  if (isPaidActive(ctx.currentPlan, now))
    return { ok: false, name: "already_paid", message: "A paid plan is already active." };
  const periodEnd = new Date(now.getTime() + coupon.durationDays * 86_400_000).toISOString();
  return { ok: true, plan: coupon.plan, periodEnd };
}

/** Startup free-mail pilot (Sojib go 21 Dec 2026): 5,000/month, 150/day,
 * first cohort capped at 50, verified domain + KYC review required.
 * SES guard: 5,000 x $0.10/1,000 = ~$0.50/startup/month; cohort ceiling
 * 250,000/month = ~$25/month. Hard caps, no overage on free pilot. */
export const STARTUP_PILOT = {
  monthlyQuota: 5_000,
  dailyCap: 150,
  cohortCap: 50,
  sesCostPer1000Usd: 0.1,
} as const;
export function startupPilotEligible(p: {
  cohortUsed: number;
  verifiedDomains: number;
  kycApproved: boolean;
}): { ok: boolean; name: string } {
  if (!p.verifiedDomains) return { ok: false, name: "domain_required" };
  if (!p.kycApproved) return { ok: false, name: "kyc_required" };
  if (p.cohortUsed >= STARTUP_PILOT.cohortCap) return { ok: false, name: "cohort_full" };
  return { ok: true, name: "eligible" };
}
export function withinStartupCaps(usedToday: number, usedMonth: number, adding: number): boolean {
  return (
    adding > 0 &&
    usedToday + adding <= STARTUP_PILOT.dailyCap &&
    usedMonth + adding <= STARTUP_PILOT.monthlyQuota
  );
}
export function startupCohortSesCeilingUsd(): number {
  return (STARTUP_PILOT.cohortCap * STARTUP_PILOT.monthlyQuota * STARTUP_PILOT.sesCostPer1000Usd) / 1000;
}

/** Pay-as-you-go credit packs (21 Dec 2026): one-time top-up, consumed only
 * after the monthly/trial quota, valid 12 months from activation, hard cap
 * at quota + remaining credits, no auto-renew, no overage beyond balance.
 * Credits are consumed on accepted send (recipient count), oldest first,
 * atomically inside replay_claim_send. Verified domain required to buy. */
export const CREDIT_PACKS = {
  pack5k: { usd: 5, credits: 5_000, label: "Credits 5,000", expiryDays: 365 },
  pack15k: { usd: 10, credits: 15_000, label: "Credits 15,000", expiryDays: 365 },
} as const;
export type CreditPackId = keyof typeof CREDIT_PACKS;
export function creditBalance(
  grants: readonly { remaining: number; expiresAt: string }[],
  now = new Date(),
): number {
  return grants
    .filter((g) => g.remaining > 0 && new Date(g.expiresAt) > now)
    .reduce((s, g) => s + g.remaining, 0);
}
/** Credits a send needs beyond quota; 0 when inside quota. */
export function creditsNeeded(used: number, adding: number, quota: number): number {
  return Math.max(0, used + adding - quota);
}
