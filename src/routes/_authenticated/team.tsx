import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({
    meta: [{ title: "Team members — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

const CARDS = [
  {
    name: "Owner",
    body: "Full workspace control: API keys, domains, webhooks, billing and members.",
  },
  {
    name: "Admin / Member roles",
    body: "Scoped permission levels so teammates get exactly the access their work needs.",
  },
  {
    name: "Invitations",
    body: "Invite teammates by email and assign a role before they join the workspace.",
  },
] as const;

function Page() {
  return (
    <>
      <PageHeader title="Team members" description="Workspace members, roles and permissions." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <article key={c.name} className="glass-card rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">{c.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
          </article>
        ))}
      </div>
      <Button disabled className="mt-6">
        Invite member
      </Button>
    </>
  );
}
