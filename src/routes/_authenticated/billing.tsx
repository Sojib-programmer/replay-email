import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, CreditCard, Receipt, Server, Sparkles, Ticket } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { DashIcon, SectionCard, StatusBadge } from "@/components/dashboard-ui";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPaymentRequest, getPlanStatus, redeemCoupon } from "@/lib/dashboard.functions";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({
    meta: [{ title: "Billing — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

const PLANS = [
  {
    name: "Free trial",
    price: "$0",
    period: "30 days, managed",
    icon: Server,
    body: "200 emails total, no card, verified domain required. The AGPL source repo is public; the Docker self-host pack is beta in the repo — there is no self-hosted plan to buy.",
  },
  {
    name: "Launch",
    price: "$9",
    period: "/month",
    icon: Sparkles,
    body: "10,000 emails/month, hard cap — sending pauses at the limit, no overage charge. Built for South Asia startups. 2 mailboxes, 2 forwarding aliases (managed onboarding).",
  },
  {
    name: "Managed Starter",
    price: "$19",
    period: "/month",
    icon: Sparkles,
    body: "50,000 emails/month, hard cap — sending pauses at the limit, no overage charge. Hosted workspace with managed sending infrastructure and suppressions. 30-day free trial: 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.",
  },
  {
    name: "Managed Growth",
    price: "$49",
    period: "/month",
    icon: Receipt,
    body: "200,000 emails/month, hard cap — sending pauses at the limit, no overage charge. Bounce handling at scale. 30-day free trial: 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.",
  },
] as const;

function Page() {
  const queryClient = useQueryClient();
  const status = useServerFn(getPlanStatus);
  const redeem = useServerFn(redeemCoupon);
  const [code, setCode] = useState("");
  const { data: plan } = useQuery({ queryKey: ["plan-status"], queryFn: () => status() });

  const redeemMutation = useMutation({
    mutationFn: (value: string) => redeem({ data: { code: value } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      toast.success("Plan activated — trial cap lifted.");
      setCode("");
      void queryClient.invalidateQueries({ queryKey: ["plan-status"] });
    },
    onError: () => toast.error("Could not redeem that coupon"),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) redeemMutation.mutate(code.trim());
  };

  const pay = useServerFn(createPaymentRequest);
  const [payResult, setPayResult] = useState<string | null>(null);
  const [payLink, setPayLink] = useState<string | null>(null);
  const payMutation = useMutation({
    mutationFn: (v: { plan: "launch" | "starter" | "growth" | "launch_yearly" | "starter_yearly" | "growth_yearly" | "pack5k" | "pack15k"; rail: "whop" | "contra" | "eps" | "airexpay" }) =>
      pay({ data: v }),
    onSuccess: (r) => {
      if (!r.ok) return void toast.error(r.error);
      setPayResult(r.instructions);
      setPayLink(r.link);
    },
    onError: () => toast.error("Could not start payment request"),
  });

  return (
    <>
      <PageHeader
        icon={CreditCard}
        eyebrow="Account"
        title="Billing"
        description="Your plan, sending limits and payment options."
      />
      <SectionCard
        title={`Current plan: ${plan ? plan.label : "…"}`}
        icon={CreditCard}
        className="mb-4"
        action={plan?.paidActive ? <StatusBadge status="active" /> : undefined}
      >
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {plan?.paidActive
            ? `Paid sending is active${plan.currentPeriodEnd ? ` until ${new Date(plan.currentPeriodEnd).toLocaleDateString()}` : ""}. The 200-email trial cap no longer applies.`
            : "Free trial: 200 recipients total, no card. Activate a paid plan to lift the cap."}
        </p>
        {!plan?.paidActive && (
          <form onSubmit={onSubmit} className="mt-4 flex max-w-md gap-2">
            <label className="sr-only" htmlFor="coupon-code">
              Coupon code
            </label>
            <Input
              id="coupon-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Coupon code"
              autoComplete="off"
              className="h-11"
            />
            <Button type="submit" disabled={redeemMutation.isPending} loading={redeemMutation.isPending}>
              <Ticket aria-hidden="true" />
              {redeemMutation.isPending ? "Redeeming…" : "Redeem"}
            </Button>
          </form>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          One coupon per account and per verified domain. Verify a domain first.
        </p>
      </SectionCard>
      {(
        <SectionCard
          title="Upgrade or top up — pay via Whop, Contra or EPS"
          icon={ArrowUpRight}
          className="mb-4"
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            Launch $9/month · Starter $19/month · Growth $49/month on Whop. Yearly pack: Launch $90/year · Starter $190/year · Growth $490/year — 2 months free, one payment for 365 days at the same monthly quota. Contra adds a $15 fee (monthly customer pays
            $24 / $34 / $64 — for Launch, Whop or EPS is better value). EPS charges ৳1,098 / ৳2,318 / ৳5,978 monthly (yearly ৳10,980 / ৳23,180 / ৳59,780) in BDT (rate assumption ৳122/$) for
            Bangladesh card, bKash and Nagad, re-checkout each period with no auto-renew. Pay-as-you-go credits: $5 for 5,000 or $10 for 15,000 (EPS ৳610 / ৳1,220; Contra $20 / $25 total incl. $15 fee — Whop/EPS better value), valid 12 months, used only after your monthly quota, hard cap at quota + credits. No charge happens on Replay: you pay on the
            rail, and your plan activates after verified payment.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["launch", "Launch — $9/month"],
                ["starter", "Starter — $19/month"],
                ["growth", "Growth — $49/month"],
                ["launch_yearly", "Launch yearly — $90/year · 2 months free"],
                ["starter_yearly", "Starter yearly — $190/year · 2 months free"],
                ["growth_yearly", "Growth yearly — $490/year · 2 months free"],
                ["pack5k", "Credits 5,000 — $5 one-time"],
                ["pack15k", "Credits 15,000 — $10 one-time"],
              ] as const
            ).map(([planId, label]) => (
              <div key={planId} className="rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
                <p className="text-sm font-semibold tracking-[-0.01em]">{label}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      ["whop", "Whop"],
                      ["contra", "Contra"],
                      ["eps", "EPS"],
                      ["airexpay", "Airexpay (verification)"],
                    ] as const
                  ).map(([rail, railLabel]) => (
                    <Button
                      key={rail}
                      variant="outline"
                      disabled={payMutation.isPending}
                      onClick={() => payMutation.mutate({ plan: planId, rail })}
                    >
                      Pay with {railLabel}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {payResult && (
            <p className="mt-4 text-sm leading-relaxed" role="status">
              {payResult}{" "}
              {payLink && (
                <a className="font-medium underline" href={payLink} target="_blank" rel="noreferrer">
                  Open checkout
                </a>
              )}
            </p>
          )}
        </SectionCard>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p) => (
          <article key={p.name} className="dash-card dash-card-hover p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold tracking-tight">{p.name}</h2>
              <DashIcon icon={p.icon} />
            </div>
            <p className="mt-4">
              <span className="dash-num text-4xl font-semibold">{p.price}</span>
              <span className="ml-1 text-sm text-muted-foreground">{p.period}</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
          </article>
        ))}
      </div>
    </>
  );
}
