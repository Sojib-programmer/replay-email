import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { PlannedBadge } from "@/components/public-layout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/suppressions")({
  head: () => ({
    meta: [{ title: "Suppressions — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader
        title="Suppressions"
        description="Bounce and complaint suppression lists, checked before sending."
      />
      <div className="mb-6 flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
        <PlannedBadge />
        <span className="text-muted-foreground">
          Sample layout only. Nothing here is saved or charged.
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Hard bounces</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sample category — no suppression data yet.
          </p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Complaints</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sample category — no suppression data yet.
          </p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Manual suppressions</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sample category — no suppression data yet.
          </p>
        </article>
      </div>
      <Button disabled className="mt-6">
        Coming soon
      </Button>
    </>
  );
}
