import { createFileRoute } from "@tanstack/react-router";

import { Users } from "lucide-react";

import { DashIcon } from "@/components/dashboard-ui";
import { PageHeader } from "@/components/page-header";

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
      <PageHeader icon={Users} eyebrow="Roadmap" title="Team members" description="Workspace members, roles and permissions." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <article key={c.name} className="dash-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><h2 className="font-semibold tracking-tight">{c.name}</h2><DashIcon icon={Users} /></div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
          </article>
        ))}
      </div>
    </>
  );
}
