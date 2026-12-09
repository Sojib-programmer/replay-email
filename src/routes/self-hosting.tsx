import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PlannedBadge, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

const d =
  "Self-host Replay.email: run the app, database and a Postal mail server on infrastructure you control.";
export const Route = createFileRoute("/self-hosting")({
  head: () => seo("/self-hosting", "Self-hosting — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero
        eyebrow="Self-hosting"
        title="Your email. Your infrastructure. Your control."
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
            Open-source release <PlannedBadge />
          </h2>
          <p className="mt-3">
            A public open-source release with install documentation is planned. During early access
            the repository is private, so self-hosting packages are not downloadable yet.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-foreground">Costs</h2>
          <p className="mt-3">
            Community Self-hosted is proposed at $0 software price. You pay your infrastructure
            provider directly for the server, IP and bandwidth.
          </p>
        </section>
      </div>
      <Button asChild>
        <Link to="/early-access">Get early access</Link>
      </Button>
      <CtaBand />
    </PublicPage>
  );
}
