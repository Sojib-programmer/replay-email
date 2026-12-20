import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

const d =
  "Managed Replay sends via Amazon SES today. Self-hosting — app, database and a Postal mail server on infrastructure you control — is the ownership path; its public install pack is on the roadmap.";
export const Route = createFileRoute("/self-hosting")({
  head: () => seo("/self-hosting", "Self-hosting — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero
        eyebrow="Self-hosting"
        title="Open source (AGPL). Docker pack on the roadmap."
        lead={d}
      />
      <div className="grid gap-8 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-xl font-semibold text-foreground">What you would run (roadmap)</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>The Replay web app and HTTP API.</li>
            <li>
              A Postgres database (Supabase-compatible) for accounts, keys, domains, webhooks and
              the email log.
            </li>
            <li>A mail engine such as Postal for actual delivery.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-foreground">What the mail server needs</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>A server or VPS with a dedicated public IP.</li>
            <li>Outbound port 25 open, or an SMTP relay you choose.</li>
            <li>
              Reverse DNS (PTR) you control, plus SPF and DKIM records on your sending domains.
            </li>
          </ul>
          <p className="mt-3">
            Some cloud providers block outbound port 25 on new accounts; check before committing, or
            plan a relay.
          </p>
        </section>
        <section>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            Open-source release
          </h2>
          <p className="mt-3">
            The source repository is public under AGPL-3.0; the Docker install pack is on the roadmap. Managed Replay (SES) is live now.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-foreground">Costs</h2>
          <p className="mt-3">
            There is no self-hosted price today because the public install pack is not released
            yet. Managed Replay is live: free trial, then $9, $19 or $49/month.
          </p>
        </section>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <a href="https://github.com/Sojib-programmer/replay-email" target="_blank" rel="noreferrer">
            View source on GitHub (AGPL-3.0)
          </a>
        </Button>
        <Button asChild variant="outline">
          <Link to="/early-access">Get started</Link>
        </Button>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
