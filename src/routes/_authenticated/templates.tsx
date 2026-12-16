import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/templates")({
  head: () => ({
    meta: [{ title: "Templates — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

const TEMPLATES = [
  {
    name: "Welcome email",
    body: "Onboard new users with a branded greeting, account details and a clear first step.",
  },
  {
    name: "Password reset",
    body: "Secure reset links with expiry copy, sent the moment a user requests one.",
  },
  {
    name: "Receipt",
    body: "Order and payment receipts with itemized totals your customers can file and trust.",
  },
] as const;

function Page() {
  return (
    <>
      <PageHeader
        title="Templates"
        description="Roadmap: reusable templates are not live yet. Send HTML/text from your code today."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => (
          <article key={t.name} className="glass-card rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">{t.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
          </article>
        ))}
      </div>
      <Button disabled className="mt-6">
        New template
      </Button>
    </>
  );
}
