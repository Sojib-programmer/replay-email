import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/suppressions")({
  head: () => ({
    meta: [{ title: "Suppressions — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

const LISTS = [
  {
    name: "Hard bounces",
    body: "Invalid addresses are suppressed automatically so they are never mailed again.",
  },
  {
    name: "Complaints",
    body: "Recipients who report spam are removed from future sends to protect your reputation.",
  },
  {
    name: "Manual suppressions",
    body: "Add addresses your team must never contact, checked before every send.",
  },
] as const;

function Page() {
  return (
    <>
      <PageHeader
        title="Suppressions"
        description="Bounce and complaint suppression lists, checked before sending."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LISTS.map((l) => (
          <article key={l.name} className="glass-card rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">{l.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{l.body}</p>
          </article>
        ))}
      </div>
      <Button disabled className="mt-6">
        Add suppression
      </Button>
    </>
  );
}
