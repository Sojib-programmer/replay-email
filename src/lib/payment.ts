import { z } from "zod";

/** Replay payment rails. Pure rules only; I/O in payment.server.ts.
 *  Whop + Contra charge USD. EPS charges BDT: amount = USD x rate, rate
 *  documented here and overridable server-side via REPLAY_BDT_PER_USD.
 *  Default 122 BDT/USD is a labelled pricing assumption (InboxNumber ৳781 ≈ $6.40 pattern; Launch ৳1,098, Starter ৳2,318, Growth ৳5,978), not a live FX quote —
 *  the exact BDT total is shown before payment and must match to activate. */
export const DEFAULT_BDT_PER_USD = 122;
export const PAYMENT_RAILS = ["whop", "contra", "eps", "airexpay"] as const;
/** Airexpay: gated internal rail. Env-configured hosted link only
 *  (REPLAY_AIREXPAY_<PLAN>_URL); no customer-live claim until merchant
 *  verification + $2 test + settlement proven. USD, no fee added. */
export type PaymentRail = (typeof PAYMENT_RAILS)[number];
export const PAID_PLANS = ["launch", "starter", "growth"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export const PLAN_PRICES_USD: Record<PaidPlan, number> = { launch: 9, starter: 19, growth: 49 };
/** Yearly pack: one payment, 365 days, same monthly quota each calendar
 *  month. Priced at 10x monthly — 2 months free vs paying monthly.
 *  Activates the base plan; no yearly checkout link = invoice fallback. */
export const YEARLY_PLANS = ["launch_yearly", "starter_yearly", "growth_yearly"] as const;
export type YearlyPlan = (typeof YEARLY_PLANS)[number];
export const YEARLY_PRICES_USD: Record<YearlyPlan, number> = {
  launch_yearly: 90,
  starter_yearly: 190,
  growth_yearly: 490,
};
export const CREDIT_PACKS_USD = { pack5k: 5, pack15k: 10 } as const;
export type CreditPack = keyof typeof CREDIT_PACKS_USD;
export const PURCHASABLE = [...PAID_PLANS, ...YEARLY_PLANS, "pack5k", "pack15k"] as const;
export type Purchasable = (typeof PURCHASABLE)[number];
export const isCreditPack = (p: Purchasable): p is CreditPack => p in CREDIT_PACKS_USD;
export const isYearlyPlan = (p: Purchasable): p is YearlyPlan => p in YEARLY_PRICES_USD;
/** Base account plan a purchase activates (yearly -> its monthly plan). */
export function basePlanFor(p: Purchasable): PaidPlan | null {
  if (isCreditPack(p)) return null;
  return isYearlyPlan(p) ? (p.replace("_yearly", "") as PaidPlan) : p;
}

export function priceFor(plan: Purchasable, rail: PaymentRail, bdtPerUsd = DEFAULT_BDT_PER_USD) {
  const usd = isCreditPack(plan)
    ? CREDIT_PACKS_USD[plan]
    : isYearlyPlan(plan)
      ? YEARLY_PRICES_USD[plan]
      : PLAN_PRICES_USD[plan];
  if (rail === "eps") return { amount: Math.round(usd * bdtPerUsd), currency: "BDT" as const };
  // Contra Free adds a $15/payment fee: plans $24/$34/$64, packs $20/$25 total.
  if (rail === "contra") return { amount: usd + 15, currency: "USD" as const };
  return { amount: usd, currency: "USD" as const };
}

export const paymentRequestSchema = z.object({
  plan: z.enum(PURCHASABLE),
  rail: z.enum(PAYMENT_RAILS),
});
export type PaymentRequestInput = z.infer<typeof paymentRequestSchema>;

export type PaymentStatus =
  | "requested"
  | "paid"
  | "activated"
  | "failed"
  | "cancelled"
  | "refunded";
const NEXT: Record<PaymentStatus, PaymentStatus[]> = {
  requested: ["paid", "failed", "cancelled", "refunded"],
  paid: ["activated", "failed", "refunded"],
  activated: ["refunded"],
  refunded: [],
  failed: ["requested"],
  cancelled: ["requested"],
};
export const canPaymentTransition = (from: PaymentStatus, to: PaymentStatus) =>
  NEXT[from].includes(to);

/** Env var holding the hosted checkout/invoice link per rail+plan.
 *  Unset = honest invoice-request fallback, never a fake checkout. */
export function paymentLinkEnv(rail: PaymentRail, plan: Purchasable): string {
  return `REPLAY_${rail.toUpperCase()}_${plan.toUpperCase()}_URL`;
}
export function resolvePaymentLink(
  rail: PaymentRail,
  plan: Purchasable,
  env: Record<string, string | undefined>,
): string | null {
  const url = env[paymentLinkEnv(rail, plan)]?.trim();
  return url && /^https:\/\//.test(url) ? url : null;
}

/** Internal verification rail is offered only with a configured checkout. */
export function isRailOffered(
  rail: PaymentRail,
  plan: Purchasable,
  env: Record<string, string | undefined>,
): boolean {
  return rail !== "airexpay" || resolvePaymentLink(rail, plan, env) !== null;
}

export const paymentWebhookSchema = z.object({
  event_id: z.string().trim().min(1).max(200),
  request_id: z.string().uuid(),
  rail: z.enum(PAYMENT_RAILS),
  plan: z.enum(PURCHASABLE),
  amount: z.number().positive(),
  currency: z.enum(["USD", "BDT"]),
  status: z.enum(["paid", "failed", "refunded", "disputed"]),
});
export type PaymentWebhookEvent = z.infer<typeof paymentWebhookSchema>;

export type StoredPaymentRequest = {
  id: string;
  userId: string;
  plan: Purchasable;
  rail: PaymentRail;
  amount: number;
  currency: "USD" | "BDT";
  status: PaymentStatus;
  providerEventId: string | null;
};

export type ActivationVerdict =
  | { ok: true; duplicate: false; periodEnd: string }
  | { ok: true; duplicate: true }
  | { ok: false; name: string; message: string };

/** Activation only on a verified paid event matching plan/rail/amount/
 *  currency exactly. Same provider event again = duplicate no-op. */
export function evaluatePaymentActivation(
  req: StoredPaymentRequest | null,
  event: PaymentWebhookEvent,
  now = new Date(),
): ActivationVerdict {
  if (!req) return { ok: false, name: "not_found", message: "Payment request not found." };
  if (req.providerEventId === event.event_id && req.status === "activated")
    return { ok: true, duplicate: true };
  if (event.status !== "paid")
    return { ok: false, name: "not_paid", message: "Payment is not paid." };
  if (req.status === "activated") return { ok: true, duplicate: true };
  if (req.status !== "requested" && req.status !== "paid")
    return { ok: false, name: "bad_state", message: `Payment request is ${req.status}.` };
  if (req.plan !== event.plan || req.rail !== event.rail)
    return { ok: false, name: "mismatch", message: "Plan or rail does not match request." };
  if (req.currency !== event.currency || Math.abs(req.amount - event.amount) > 0.001)
    return { ok: false, name: "amount_mismatch", message: "Amount does not match request." };
  return {
    ok: true,
    duplicate: false,
    periodEnd: new Date(
      now.getTime() + (isCreditPack(req.plan) || isYearlyPlan(req.plan) ? 365 : 30) * 86_400_000,
    ).toISOString(),
  };
}

export const isReversalEvent = (event: PaymentWebhookEvent) =>
  event.status === "refunded" || event.status === "disputed";

export type ReversalVerdict =
  | { ok: true; duplicate: boolean }
  | { ok: false; name: string; message: string };

/** Refund or dispute: money went back, so what it bought goes back too.
 *  Any refund, partial included, is a full reversal. A request refunded
 *  before activation is closed, so a late paid event cannot activate it. */
export function evaluatePaymentReversal(
  req: StoredPaymentRequest | null,
  event: PaymentWebhookEvent,
): ReversalVerdict {
  if (!req) return { ok: false, name: "not_found", message: "Payment request not found." };
  if (!isReversalEvent(event))
    return { ok: false, name: "not_reversal", message: "Event is not a refund or dispute." };
  if (req.plan !== event.plan || req.rail !== event.rail)
    return { ok: false, name: "mismatch", message: "Plan or rail does not match request." };
  return { ok: true, duplicate: req.status === "refunded" };
}

/** Constant-time-ish shared-secret check for the payment webhook header. */
export function isValidWebhookSecret(
  provided: string | null,
  expected: string | undefined,
): boolean {
  if (!provided || !expected) return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < provided.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
