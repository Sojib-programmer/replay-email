import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Reveal } from "@/components/reveal";
import { CASE_STUDIES } from "@/lib/case-studies";
import { ArchitectureDiagram, EcosystemDiagram } from "@/components/proof-diagrams";
import { ProofWall } from "@/components/proof-wall";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Replay proof library: Kyify, Resale.bd, Marketplaces.bd and Cyber.bd Delivered; AffiLayer seed Sent, delivery pending — honest status, ranges only, no invented numbers.";

export const Route = createFileRoute("/case-studies/")({
  head: () => ({
    ...seo("/case-studies", "Case studies — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Case studies", path: "/case-studies" },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Case studies" title="Real products. Real mail. Delivered." lead={d} />
      <Reveal as="section" aria-label="Disclosure" className="pb-10">
        <div className="flex gap-4 rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <ShieldCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Disclosure.</strong> Every case below is a
            MarketSync Global ecosystem product, not an independent endorsement. Each page states
            exactly what is proven and what is not.
          </p>
        </div>
      </Reveal>
      <ProofWall />
      <div className="grid gap-5 pb-10"><EcosystemDiagram /><ArchitectureDiagram /></div>
      <section aria-label="All case studies" className="grid gap-5 pb-14 md:grid-cols-2">
        {CASE_STUDIES.map((study, i) => (
          <Reveal key={study.slug} as="article" delay={(i % 2) * 80} className="feature-card premium-card rounded-2xl border bg-card p-6">
            <p className="inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
              {study.statusLabel}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{study.name}</h2>
            <p className="mt-1 font-medium">{study.useCase}</p>
            <p className="mt-2 leading-relaxed text-muted-foreground">{study.description}</p>
            <p className="mt-3 font-mono text-sm text-muted-foreground">{study.domain}</p>
            <Link
              to={`/case-studies/${study.slug}` as "/case-studies/kyify"}
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
            >
              Read case study <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Reveal>
        ))}
      </section>
      <CtaBand />
    </PublicPage>
  );
}
