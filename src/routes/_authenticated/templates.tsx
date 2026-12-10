import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/templates")({
  head: () => ({
    meta: [{ title: "Templates — Replay.email" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader
        title="Templates"
        description="Reusable email templates with HTML preview and editing."
      />
      <div className="mb-6 flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
        <span className="text-muted-foreground">
          Manage this area of your Replay.email workspace.
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Welcome email</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Reusable template for your workspace.
          </p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Password reset</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Reusable template for your workspace.
          </p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Receipt</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Reusable template for your workspace.
          </p>
        </article>
      </div>
      <Button disabled className="mt-6">
        Get started
      </Button>
    </>
  );
}
