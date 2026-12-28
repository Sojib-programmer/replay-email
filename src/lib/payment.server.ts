import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  basePlanFor,
  DEFAULT_BDT_PER_USD,
  evaluatePaymentActivation,
  evaluatePaymentReversal,
  isReversalEvent,
  priceFor,
  resolvePaymentLink,
  isCreditPack,
  type Purchasable,
  type PaymentRail,
  type PaymentWebhookEvent,
  type StoredPaymentRequest,
} from "./payment";
import { getAccountPlan } from "./plan.server";
import { isPaidActive } from "./plan";

/* payment_requests ships via docs/payment-requests-migration.sql.
 * Until applied + rail links configured, requests fail honest, no charge. */
type Row = Record<string, unknown>;
const db = supabaseAdmin as unknown as {
  from: (t: string) => {
    select: (c: string) => {
      eq: (c: string, v: string) => {
        maybeSingle: () => Promise<{ data: Row | null; error: { message: string } | null }>;
      };
    };
    insert: (v: Row) => Promise<{ error: { message: string } | null }> & {
      select: (c: string) => {
        single: () => Promise<{ data: Row | null; error: { message: string } | null }>;
      };
    };
    update: (v: Row) => {
      eq: (c: string, v: string) => Promise<{ error: { message: string } | null }>;
    };
  };
};

const paymentRpc = (fn: string, args: Record<string, unknown>) =>
  (
    supabaseAdmin as unknown as {
      rpc: (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: string | null; error: { message: string } | null }>;
    }
  ).rpc(fn, args);

const RAIL_LABEL: Record<PaymentRail, string> = {
  whop: "Whop (international card; REPLAY product/payout setup pending)",
  contra: "Contra (international invoice; includes $15 Contra fee)",
  eps: "EPS via Pay Core (Bangladesh card / bKash / Nagad; re-checkout each period, no auto-renew)",
  airexpay: "Airexpay (internal verification — checkout not live for customers yet)",
};

export async function createPaymentRequestFor(userId: string, plan: Purchasable, rail: PaymentRail) {
  if (!isCreditPack(plan) && isPaidActive(await getAccountPlan(userId)))
    return { ok: false as const, error: "A paid plan is already active." };
  const { data: domains } = await supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", userId)
    .eq("status", "verified");
  if (!domains?.length)
    return { ok: false as const, error: "Verify a sending domain first, then upgrade." };

  const rate = Number(process.env["REPLAY_BDT_PER_USD"]) || DEFAULT_BDT_PER_USD;
  const { amount, currency } = priceFor(plan, rail, rate);
  const { data, error } = await db
    .from("payment_requests")
    .insert({ user_id: userId, plan, rail, amount, currency, status: "requested" })
    .select("id")
    .single();
  if (error || !data)
    return {
      ok: false as const,
      error: "Payment requests are not available yet. Contact us to activate manually.",
    };
  const link = resolvePaymentLink(rail, plan, process.env);
  return {
    ok: true as const,
    requestId: data['id'] as string,
    plan,
    rail,
    amount,
    currency,
    link,
    instructions: link
      ? `Pay ${amount} ${currency} via ${RAIL_LABEL[rail]} using the checkout link. Your purchase activates after verified payment — no charge happens on Replay itself.`
      : `${RAIL_LABEL[rail]} checkout link is not configured yet. This request (${amount} ${currency}) is recorded — we will send the invoice/payment link, and activate only after verified payment. No charge now.`,
  };
}

/** Customer records manual proof (transaction reference) for review.
 *  Proof alone never activates; verified event/manual approval does. */
export async function recordPaymentProofFor(userId: string, requestId: string, note: string) {
  const { data } = await db
    .from("payment_requests")
    .select("id, user_id, status")
    .eq("id", requestId)
    .maybeSingle();
  if (!data || data['user_id'] !== userId)
    return { ok: false as const, error: "Payment request not found." };
  const { error } = await db
    .from("payment_requests")
    .update({ proof_note: note.slice(0, 500), updated_at: new Date().toISOString() })
    .eq("id", requestId);
  return error
    ? { ok: false as const, error: "Could not record proof." }
    : { ok: true as const, message: "Proof recorded. Activation follows verified payment." };
}

export async function applyPaymentWebhook(event: PaymentWebhookEvent) {
  const { data, error } = await db
    .from("payment_requests")
    .select("id, user_id, plan, rail, amount, currency, status, provider_event_id")
    .eq("id", event.request_id)
    .maybeSingle();
  if (error) return { ok: false, status: 500, error: "Could not load payment request" };
  const req: StoredPaymentRequest | null = data
    ? {
        id: data['id'] as string,
        userId: data['user_id'] as string,
        plan: data['plan'] as Purchasable,
        rail: data['rail'] as PaymentRail,
        amount: Number(data['amount']),
        currency: data['currency'] as "USD" | "BDT",
        status: data['status'] as StoredPaymentRequest["status"],
        providerEventId: (data['provider_event_id'] as string | null) ?? null,
      }
    : null;
  if (isReversalEvent(event)) return applyPaymentReversal(req, event);
  const verdict = evaluatePaymentActivation(req, event);
  if (!verdict.ok) return { ok: false, status: 422, error: verdict.message, name: verdict.name };
  if (verdict.duplicate) return { ok: true, status: 200, duplicate: true };

  // Grant and status change commit together in Postgres, under a lock on
  // the request, so a refund can never be overtaken by a late grant.
  const plan = req!.plan;
  const credits = isCreditPack(plan) ? (plan === "pack5k" ? 5_000 : 15_000) : null;
  const { data: outcome, error: activateError } = await paymentRpc("replay_activate_payment", {
    p_request: req!.id,
    p_event_id: event.event_id,
    // Yearly pack activates its base plan for 365 days (verdict period).
    p_base_plan: basePlanFor(plan),
    p_credits: credits,
    p_period_end: verdict.periodEnd,
  });
  if (activateError) {
    console.error(`[payment] activation failed: ${activateError.message}`);
    return { ok: false, status: 500, error: "Could not activate the purchase" };
  }
  if (outcome === "duplicate") return { ok: true, status: 200, duplicate: true };
  if (outcome !== "ok")
    return { ok: false, status: 422, name: "bad_state", error: "Payment request is closed." };
  return {
    ok: true,
    status: 200,
    activated: true,
    plan,
    ...(credits === null ? {} : { credits }),
  };
}

/** Refund/dispute: closes the request for good, zeroes its unspent credits
 *  and cancels the plan it paid for, all in one transaction. Credits already
 *  spent on delivered mail cannot be unsent. */
async function applyPaymentReversal(req: StoredPaymentRequest | null, event: PaymentWebhookEvent) {
  const verdict = evaluatePaymentReversal(req, event);
  if (!verdict.ok) return { ok: false, status: 422, error: verdict.message, name: verdict.name };
  if (verdict.duplicate) return { ok: true, status: 200, duplicate: true };
  const { data: outcome, error } = await paymentRpc("replay_reverse_payment", {
    p_request: req!.id,
  });
  if (error || (outcome !== "ok" && outcome !== "duplicate")) {
    console.error(`[payment] reversal failed: ${error?.message ?? outcome}`);
    return { ok: false, status: 500, error: "Could not reverse the purchase" };
  }
  return { ok: true, status: 200, refunded: true, plan: req!.plan };
}
