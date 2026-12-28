import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

const d =
  "Managed Replay sends via Amazon SES today. Self-hosting — app, database and a Postal mail server on infrastructure you control — is the ownership path; its Docker install pack is in the repo (beta).";
export const Route = createFileRoute("/self-hosting")({
  head: () => seo("/self-hosting", "Self-hosting — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero
        eyebrow="Self-hosting"
        title="Open source (AGPL). Docker pack in the repo (beta)."
        lead={d}
      />
      <div className="grid gap-8 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-xl font-semibold text-foreground">What you run</h2>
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
            The source repository is public under AGPL-3.0; the Docker install pack is in the repo (beta). Managed Replay (SES) is live now.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-foreground">Install (beta)</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li>Create your own Supabase project and apply the schema with self-host/apply-schema.sh.</li>
            <li>Copy .env.example to .env and fill in your Supabase and SES or Postal values.</li>
            <li>Run docker compose up -d --build, then put a TLS reverse proxy in front.</li>
          </ol>
          <p className="mt-3">
            Full guide: self-host/README.md in the repo. Beta means the pack is new — managed
            Replay remains the supported deployment today.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-foreground">Costs</h2>
          <p className="mt-3">
            Self-hosting is free — you pay your own server, database and mail engine. Managed
            Replay is live: free trial, then $9, $19 or $49/month.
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
