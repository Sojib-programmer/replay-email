import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "Replay refund policy for managed plans.";
export const Route = createFileRoute("/refund-policy")({
  head: () => seo("/refund-policy", "Refund Policy — Replay", d),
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
            Refund terms shown at purchase apply to managed plans. If a charge does not match your
            plan terms, contact us and we will review it fairly.
          </p>
        </section>
        <p className="text-sm">Last updated 2026-12-10. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
