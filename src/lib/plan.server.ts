import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { hashApiKey } from "./email-api";
import {
  classifyCouponDbError,
  evaluateRedemption,
  isPaidActive,
  type AccountPlan,
  type Coupon,
  type PlanId,
} from "./plan";

/* account_plans / coupons / coupon_redemptions ship via the idempotent
 * docs/plan-coupon-migration.sql — apply via Lovable and verify the tables
 * exist before expecting redemption to work. 14 Dec 2026: live query proved
 * all three tables missing, so every redeem hit the fallback below while
 * plan lookups silently fell back to trial. Errors are now logged with a
 * classification so a missing migration is visible in server logs. */
function logCouponDbError(where: string, error: { code?: string; message: string }) {
  console.error(
    `[coupon] ${where} failed: ${classifyCouponDbError(error)} (${error.code ?? "no-code"}: ${error.message})`,
  );
}
type Row = Record<string, unknown> & {
  id?: unknown;
  plan?: unknown;
  status?: unknown;
  current_period_end?: unknown;
  percent_off?: unknown;
  duration_days?: unknown;
  max_redemptions?: unknown;
  redeemed_count?: unknown;
  expires_at?: unknown;
  active?: unknown;
};
const db = supabaseAdmin as unknown as {
  from: (t: string) => {
    select: (c: string) => {
      eq: (
        c: string,
        v: string,
      ) => {
        maybeSingle: () => Promise<{ data: Row | null; error: { message: string } | null }>;
        limit: (n: number) => Promise<{ data: Row[] | null; error: { message: string } | null }>;
      };
      in: (
        c: string,
        v: string[],
      ) => {
        limit: (n: number) => Promise<{ data: Row[] | null; error: { message: string } | null }>;
      };
    };
    insert: (v: Row) => Promise<{ error: { code?: string; message: string } | null }>;
    upsert: (v: Row, o: { onConflict: string }) => Promise<{ error: { message: string } | null }>;
    update: (v: Row) => {
      eq: (
        c: string,
        v: string,
      ) => {
        lt: (
          c: string,
          v: number,
        ) => {
          select: (c: string) => Promise<{ data: Row[] | null; error: { message: string } | null }>;
        };
      };
    };
  };
};

const toPlan = (r: Row | null): AccountPlan | null =>
  r
    ? {
        plan: r.plan as PlanId,
        status: r.status as AccountPlan["status"],
        currentPeriodEnd: (r.current_period_end as string | null) ?? null,
      }
    : null;

/** Null (trial) when no row, or when the migration has not run yet. */
export async function getAccountPlan(userId: string): Promise<AccountPlan | null> {
  const { data, error } = await db
    .from("account_plans")
    .select("plan, status, current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    logCouponDbError("getAccountPlan", error);
    return null;
  }
  return toPlan(data);
}

export async function hasPaidExemption(userId: string): Promise<boolean> {
  return isPaidActive(await getAccountPlan(userId));
}

export async function redeemCouponFor(userId: string, code: string) {
  const codeHash = await hashApiKey(code); // SHA-256 hex; plaintext never stored
  const { data: c, error: couponError } = await db
    .from("coupons")
    .select(
      "id, plan, percent_off, duration_days, max_redemptions, redeemed_count, expires_at, active",
    )
    .eq("code_hash", codeHash)
    .maybeSingle();
  if (couponError) {
    logCouponDbError("redeemCouponFor/coupons", couponError);
    return { ok: false as const, error: "Coupon redemption is not available yet." };
  }
  const coupon: Coupon | null = c
    ? {
        plan: c.plan as Coupon["plan"],
        percentOff: c.percent_off as number,
        durationDays: c.duration_days as number,
        maxRedemptions: (c.max_redemptions as number | null) ?? null,
        redeemedCount: c.redeemed_count as number,
        expiresAt: (c.expires_at as string | null) ?? null,
        active: c.active as boolean,
      }
    : null;

  const { data: domains } = await supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", userId)
    .eq("status", "verified");
  const verifiedDomains = (domains ?? []).map((d) => d.name);

  const [byAccount, byDomain, currentPlan] = await Promise.all([
    db.from("coupon_redemptions").select("id").eq("user_id", userId).limit(1),
    verifiedDomains.length
      ? db.from("coupon_redemptions").select("id").in("domain", verifiedDomains).limit(1)
      : Promise.resolve({ data: [] as Row[], error: null }),
    getAccountPlan(userId),
  ]);
  // Fail closed: a missing coupon_redemptions table must not read as
  // "never redeemed" and then fail confusingly at insert time.
  const lookupError = byAccount.error ?? byDomain.error;
  if (lookupError) {
    logCouponDbError("redeemCouponFor/redemptions", lookupError);
    return { ok: false as const, error: "Coupon redemption is not available yet." };
  }

  const verdict = evaluateRedemption(coupon, {
    accountAlreadyRedeemed: Boolean(byAccount.data?.length),
    domainAlreadyRedeemed: Boolean(byDomain.data?.length),
    verifiedDomains,
    currentPlan,
  });
  if (!verdict.ok || !c)
    return { ok: false as const, error: verdict.ok ? "Invalid coupon." : verdict.message };

  // Slot claim + redemption record happen in one Postgres function: the
  // count is incremented against the stored value under a row lock, so
  // concurrent redeemers cannot both pass the cap. Unique(user_id) and
  // Unique(domain) still reject repeats and hand the slot back.
  const { data: claim, error: claimError } = await (
    supabaseAdmin as unknown as {
      rpc: (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: string | null; error: { code?: string; message: string } | null }>;
    }
  ).rpc("replay_redeem_coupon", {
    p_coupon: c.id,
    p_user: userId,
    p_domain: verifiedDomains[0],
  });
  if (claimError) {
    logCouponDbError("redeemCouponFor/claim", claimError);
    return { ok: false as const, error: "Coupon redemption is not available yet." };
  }
  if (claim === "duplicate")
    return { ok: false as const, error: "Coupon already redeemed for this account or domain." };
  if (claim !== "ok") return { ok: false as const, error: "That coupon is fully redeemed." };

  const { error: planError } = await db.from("account_plans").upsert(
    {
      user_id: userId,
      plan: verdict.plan,
      status: "active",
      source: "coupon",
      coupon_id: c.id,
      current_period_end: verdict.periodEnd,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (planError)
    return { ok: false as const, error: "Could not activate the plan. Contact support." };
  return { ok: true as const, plan: verdict.plan, periodEnd: verdict.periodEnd };
}
