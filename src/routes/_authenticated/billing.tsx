import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({
    meta: [{ title: "Billing — Replay.email" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader
        title="Billing"
        description="Managed plans are available. No payment is taken here."
      />
      <div className="mb-6 flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
        <span className="text-muted-foreground">
          Manage this area of your Replay.email workspace.
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Community Self-hosted — $0 software</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">You provide the infrastructure.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Managed Starter — $19/month</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Get started to activate.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Managed Growth — $49/month</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Get started to activate.</p>
        </article>
      </div>
      <Button disabled className="mt-6">
        Get started
      </Button>
    </>
  );
}
