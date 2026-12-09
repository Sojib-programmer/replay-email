import { Link, createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { CtaBand, PageHero, PlannedBadge, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { PLANS } from "@/lib/site-content";

const d =
  "Replay.email pricing: Community Self-hosted proposed at $0 software price; managed plans are planned and not purchasable yet.";
export const Route = createFileRoute("/pricing")({
  head: () => seo("/pricing", "Pricing — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Pricing" title="Pay for infrastructure, not permission" lead={d} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p, i) => (
          <article
            key={p.name}
            className={
              i === 1
                ? "gradient-border flex flex-col rounded-xl p-6"
                : "flex flex-col rounded-xl border bg-card p-6"
            }
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{p.name}</h2>
              <PlannedBadge
                className={
                  i === 1 ? "bg-gradient-corporate border-transparent text-white" : undefined
                }
              />
            </div>
            <p className="mt-3 text-4xl font-semibold">{p.price}</p>
            <p className="text-sm text-muted-foreground">{p.period}</p>
            <ul className="mt-5 grid flex-1 gap-2 text-sm text-muted-foreground">
              {p.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  {point}
                </li>
              ))}
            </ul>
            <Button asChild className="mt-6 w-full">
              <Link to="/early-access">{p.cta}</Link>
            </Button>
          </article>
        ))}
      </div>
      <section className="mt-12 grid gap-4 text-[15px] leading-relaxed text-muted-foreground md:grid-cols-2">
        <div className="rounded-xl border bg-card p-6">
          <h2 className="font-semibold text-foreground">Infrastructure costs</h2>
          <p className="mt-2">
            Self-hosted pricing excludes your server, IP address, bandwidth and any SMTP relay.
            Those are billed by your providers, not by Replay.
          </p>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <h2 className="font-semibold text-foreground">Usage</h2>
          <p className="mt-2">
            Managed usage limits and overage pricing are not final. Nothing on this page can be
            purchased today; join early access for launch pricing.
          </p>
        </div>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
