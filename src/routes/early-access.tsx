import { Link, createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { WordmarkInline } from "@/components/logo";
import { seo } from "@/lib/seo";

const d = "Get started with Replay, the managed transactional email API (open-source AGPL repo public; Docker self-host pack in the repo (beta)).";
export const Route = createFileRoute("/early-access")({
  head: () => seo("/early-access", "Get started — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Get started" title="Get started" lead={d} />
      <div className="grid gap-4 pb-20">
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-semibold">Start sending</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Create your account, add an API key, verify your sending domain and configure webhooks —
            then send your first email and track it in the log.
          </p>
          <Button asChild className="mt-4">
            <Link to="/auth" search={{ mode: "signup" }}>
              Create account
            </Link>
          </Button>
        </section>
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-semibold">Self-host <WordmarkInline /></h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Managed Replay is live today. The public self-host install pack is on the roadmap and
            there is no early-access or self-host access to grant yet — read the self-hosting
            guide for the current state.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild variant="outline"><Link to="/self-hosting">Self-hosting guide</Link></Button>
            <Button asChild variant="ghost"><Link to="/contact">Contact us</Link></Button>
          </div>
        </section>
        <p className="text-sm text-muted-foreground">
          Launch $9/month (10,000 emails, South Asia startups) · Managed Starter $19/month (50,000) · Managed Growth $49/month (200,000) ·
          monthly hard cap, no overage charge · 30-day free trial: 200 emails total maximum per customer, no
          card, verified domain required, one per workspace/domain.
        </p>
      </div>
    </PublicPage>
  );
}
