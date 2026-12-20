import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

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
    name: "Community Self-hosted — $0 software",
    body: "Run Replay on your own server, IP and DNS. You own the full sending stack.",
  },
  {
    name: "Managed Starter — $19/month",
    body: "50,000 emails/month included, overage $0.50 per 1,000. Hosted workspace with managed sending infrastructure and suppressions. 30-day free trial: 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.",
  },
  {
    name: "Managed Growth — $49/month",
    body: "200,000 emails/month included, overage $0.50 per 1,000. Bounce handling at scale. 30-day free trial: 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.",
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
    mutationFn: (v: { plan: "starter" | "growth"; rail: "whop" | "contra" | "eps" }) =>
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
      <PageHeader title="Billing" description="Your plan, sending limits and invoices." />
      <section className="glass-card mb-4 rounded-xl border p-5" aria-label="Current plan">
        <h2 className="font-semibold tracking-tight">
          Current plan: {plan ? plan.label : "…"}
          {plan?.paidActive ? " (active)" : ""}
        </h2>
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
            <Button type="submit" className="h-11" disabled={redeemMutation.isPending}>
              {redeemMutation.isPending ? "Redeeming…" : "Redeem"}
            </Button>
          </form>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          One coupon per account and per verified domain. Verify a domain first.
        </p>
      </section>
      {!plan?.paidActive && (
        <section className="glass-card mb-4 rounded-xl border p-5" aria-label="Upgrade">
          <h2 className="font-semibold tracking-tight">Upgrade — pay via Whop, Contra or EPS</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Starter $19/month · Growth $49/month on Whop. Contra adds a $15 fee (customer pays
            $34 / $64). EPS charges ৳2,318 / ৳5,978 in BDT (rate assumption ৳122/$) for
            Bangladesh card, bKash and Nagad, monthly re-checkout with no auto-renew. No charge happens on Replay: you pay on the
            rail, and your plan activates after verified payment.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(
              [
                ["starter", "Starter — $19/month"],
                ["growth", "Growth — $49/month"],
              ] as const
            ).map(([planId, label]) => (
              <div key={planId} className="rounded-lg border p-4">
                <p className="text-sm font-medium">{label}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      ["whop", "Whop"],
                      ["contra", "Contra"],
                      ["eps", "EPS"],
                    ] as const
                  ).map(([rail, railLabel]) => (
                    <Button
                      key={rail}
                      className="h-11"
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
        </section>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((p) => (
          <article key={p.name} className="glass-card rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">{p.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
          </article>
        ))}
      </div>
    </>
  );
}
