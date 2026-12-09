import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { PlannedBadge } from "@/components/public-layout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({
    meta: [{ title: "Team members — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Team members" description="Workspace members, roles and permissions." />
      <div className="mb-6 flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
        <PlannedBadge />
        <span className="text-muted-foreground">
          Sample layout only. Nothing here is saved or charged.
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Owner</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">You — the only real member today.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Admin / Member roles</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Planned permission levels.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Invitations</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Planned invite flow.</p>
        </article>
      </div>
      <Button disabled className="mt-6">
        Coming soon
      </Button>
    </>
  );
}
