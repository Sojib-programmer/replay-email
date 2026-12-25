import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  DEFAULT_BDT_PER_USD,
  evaluatePaymentActivation,
  evaluatePaymentReversal,
  isReversalEvent,
  priceFor,
  resolvePaymentLink,
  isRailOffered,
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
    upsert: (v: Row, o: { onConflict: string }) => Promise<{ error: { message: string } | null }>;
  };
};

const RAIL_LABEL: Record<PaymentRail, string> = {
  whop: "Whop (international card; REPLAY product/payout setup pending)",
  contra: "Contra (international invoice; includes $15 Contra fee)",
  eps: "EPS via Pay Core (Bangladesh card / bKash / Nagad; monthly re-checkout, no auto-renew)",
  airexpay: "Airexpay (internal verification — checkout not live for customers yet)",
};

export async function createPaymentRequestFor(userId: string, plan: Purchasable, rail: PaymentRail) {
  if (!isRailOffered(rail, plan, process.env))
    return { ok: false as const, error: "That payment option is not available." };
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

  if (isCreditPack(req!.plan)) {
    const credits = req!.plan === "pack5k" ? 5_000 : 15_000;
    const { error: grantError } = await db.from("credit_grants").insert({
      user_id: req!.userId,
      pack: req!.plan,
      credits,
      remaining: credits,
      expires_at: verdict.periodEnd,
      payment_request_id: req!.id,
    });
    if (grantError) return { ok: false, status: 500, error: "Could not grant credits" };
    await db.from("payment_requests").update({
      status: "activated", provider_event_id: event.event_id,
      updated_at: new Date().toISOString(),
    }).eq("id", req!.id);
    return { ok: true, status: 200, activated: true, plan: req!.plan, credits };
  }
  const { error: planError } = await db.from("account_plans").upsert(
    {
      user_id: req!.userId,
      plan: req!.plan,
      status: "active",
      source: "payment",
      current_period_end: verdict.periodEnd,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (planError) return { ok: false, status: 500, error: "Could not activate plan" };
  await db
    .from("payment_requests")
    .update({
      status: "activated",
      provider_event_id: event.event_id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", req!.id);
  return { ok: true, status: 200, activated: true, plan: req!.plan };
}

/** Refund/dispute: close the request first (so it can never activate or
 *  re-grant), then take back what it bought. Credits already spent on
 *  delivered mail cannot be unsent; the unspent balance drops to zero. */
async function applyPaymentReversal(req: StoredPaymentRequest | null, event: PaymentWebhookEvent) {
  const verdict = evaluatePaymentReversal(req, event);
  if (!verdict.ok) return { ok: false, status: 422, error: verdict.message, name: verdict.name };
  if (verdict.duplicate) return { ok: true, status: 200, duplicate: true };
  const now = new Date().toISOString();
  const { error: closeError } = await supabaseAdmin
    .from("payment_requests")
    .update({ status: "refunded", updated_at: now })
    .eq("id", req!.id);
  if (closeError) return { ok: false, status: 500, error: "Could not record the refund" };
  if (!verdict.revoke) return { ok: true, status: 200, refunded: true, revoked: false };

  if (isCreditPack(req!.plan)) {
    const { error } = await supabaseAdmin
      .from("credit_grants")
      .update({ remaining: 0, expires_at: now })
      .eq("payment_request_id", req!.id);
    if (error) return { ok: false, status: 500, error: "Could not revoke credits" };
    return { ok: true, status: 200, refunded: true, revoked: true, plan: req!.plan };
  }
  const { error } = await supabaseAdmin
    .from("account_plans")
    .update({ status: "cancelled", updated_at: now })
    .eq("user_id", req!.userId)
    .eq("source", "payment")
    .eq("plan", req!.plan);
  if (error) return { ok: false, status: 500, error: "Could not cancel the plan" };
  return { ok: true, status: 200, refunded: true, revoked: true, plan: req!.plan };
}
