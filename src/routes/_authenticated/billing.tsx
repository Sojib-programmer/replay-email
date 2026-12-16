import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlanStatus, redeemCoupon } from "@/lib/dashboard.functions";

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
    body: "50,000 emails/month included, overage $0.50 per 1,000. Hosted workspace with managed sending infrastructure, suppressions (templates roadmap). 30-day free trial: 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.",
  },
  {
    name: "Managed Growth — $49/month",
    body: "200,000 emails/month included, overage $0.50 per 1,000. Team members and roles and bounce handling at scale. 30-day free trial: 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.",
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((p) => (
          <article key={p.name} className="glass-card rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">{p.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
          </article>
        ))}
      </div>
      <Button disabled className="mt-6">
        Manage plan
      </Button>
    </>
  );
}
