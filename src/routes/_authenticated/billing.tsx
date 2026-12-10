import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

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
    body: "Hosted workspace with managed sending infrastructure, templates and suppressions.",
  },
  {
    name: "Managed Growth — $49/month",
    body: "Team members and roles, higher sending limits and bounce handling at scale.",
  },
] as const;

function Page() {
  return (
    <>
      <PageHeader title="Billing" description="Your plan, sending limits and invoices." />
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
