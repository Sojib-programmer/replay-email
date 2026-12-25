import { Link, createFileRoute } from "@tanstack/react-router";

import { LayoutTemplate } from "lucide-react";

import { DashIcon } from "@/components/dashboard-ui";
import { PageHeader } from "@/components/page-header";
import { EMAIL_TEMPLATES } from "@/lib/email-templates";

export const Route = createFileRoute("/_authenticated/templates")({
  head: () => ({
    meta: [{ title: "Templates — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader
        icon={LayoutTemplate}
        eyebrow="Workspace"
        title="Templates"
        description="Seven starter templates load straight into Compose. Saved templates with variables are roadmap."
      />
      <div className="dash-card mb-4 p-5 text-sm leading-relaxed sm:p-6">
        <p>
          Open <strong>Compose</strong> in{" "}
          <Link to="/mailbox" className="font-medium text-primary underline-offset-4 hover:underline">
            Mailbox
          </Link>{" "}
          or{" "}
          <Link to="/emails" className="font-medium text-primary underline-offset-4 hover:underline">
            Email activity
          </Link>{" "}
          and choose <strong>Load template</strong> — the subject and plain text fill in for you to
          edit, and sending stays blocked until every {"{{placeholder}}"} is replaced. Designed
          HTML versions are copy-paste in{" "}
          <a
            href="/tools/email-templates"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Tools → Email templates
          </a>{" "}
          and send via the API as <code className="font-mono text-xs">POST /api/public/emails</code>{" "}
          with your rendered HTML/text.
        </p>
        <p className="mt-3 text-muted-foreground">
          Roadmap: saved dashboard templates with a template ID and variables are not live yet.
          Nothing here is stored server-side today — loading a template only fills your Compose
          form.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EMAIL_TEMPLATES.map((t) => (
          <article key={t.id} className="dash-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold tracking-tight">{t.name}</h2>
              <DashIcon icon={LayoutTemplate} />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.use}</p>
            <p className="mt-3 font-mono text-xs text-muted-foreground">{t.subject}</p>
          </article>
        ))}
      </div>
    </>
  );
}
