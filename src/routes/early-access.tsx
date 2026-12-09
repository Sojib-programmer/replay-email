import { Link, createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo, GITHUB_URL } from "@/lib/seo";

const d =
  "Get early access to Replay.email, the self-hosted transactional email API under development.";
export const Route = createFileRoute("/early-access")({
  head: () => seo("/early-access", "Get early access — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Early access" title="Get early access" lead={d} />
      <div className="grid gap-4 pb-20">
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-semibold">Try the implemented build</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Sign in to create API keys, verify a domain, configure webhooks and inspect the email
            log. Delivery through Postal is being connected, so accepted mail may show as queued.
          </p>
          <Button asChild className="mt-4">
            <Link to="/auth">Sign in</Link>
          </Button>
        </section>
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-semibold">Follow the open-source release</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The public open-source release is planned. The repository is private during early
            access, so the GitHub link below will not open publicly yet.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub (private, early access)
            </a>
          </Button>
        </section>
        <p className="text-sm text-muted-foreground">
          Managed plans are planned and not purchasable. No payment is taken on this site.
        </p>
      </div>
    </PublicPage>
  );
}
