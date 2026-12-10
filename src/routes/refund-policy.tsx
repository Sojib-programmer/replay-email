import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "Replay.email refund policy for managed plans.";
export const Route = createFileRoute("/refund-policy")({
  head: () => seo("/refund-policy", "Refund Policy — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Refund Policy" title="Refund Policy" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Self-hosted</h2>
          <p className="mt-2">
            Community Self-hosted software is $0; infrastructure you buy from third parties is
            billed by those providers under their terms.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Managed plans</h2>
          <p className="mt-2">
            No payment is taken on this site today. When paid managed plans activate, refund terms
            shown at purchase will apply; contact us about billing errors and we will review them
            fairly.
          </p>
        </section>
        <p className="text-sm">
          Last updated 2026-12-10. Replay.email is a MarketSync Global product.
        </p>
      </div>
    </PublicPage>
  );
}
