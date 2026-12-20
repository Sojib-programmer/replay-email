import { createFileRoute } from "@tanstack/react-router";

import { LayoutTemplate } from "lucide-react";

import { DashIcon } from "@/components/dashboard-ui";
import { PageHeader } from "@/components/page-header";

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
        icon={LayoutTemplate}
        eyebrow="Roadmap"
        title="Templates"
        description="Roadmap: reusable templates are not live yet. Send HTML/text from your code today."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => (
          <article key={t.name} className="dash-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><h2 className="font-semibold tracking-tight">{t.name}</h2><DashIcon icon={LayoutTemplate} /></div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
          </article>
        ))}
      </div>
    </>
  );
}
