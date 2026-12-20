import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ShieldCheck, X } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import type { CaseStudy } from "@/lib/case-studies";

export function CaseStudyPage({ study }: { study: CaseStudy }) {
  return (
    <PublicPage wide>
      <PageHero
        eyebrow={`Case study · ${study.name} · ${study.statusLabel}`}
        title={study.headline}
        lead={study.description}
      />
      <section aria-label="Disclosure" className="pb-10">
        <div className="flex gap-4 rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <ShieldCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Disclosure.</strong> Replay and {study.name} are
            both MarketSync Global ecosystem products. This is not an independent third-party
            endorsement. Status is <strong className="text-foreground">{study.statusLabel}</strong>{" "}
            on <span className="font-mono">{study.domain}</span>. Where there is no data, this page
            says so.
          </p>
        </div>
      </section>
      <ol aria-label="Case study structure" className="grid gap-3 pb-12 sm:grid-cols-4">
        {["1 · Problem", "2 · Solution", "3 · Live proof", "4 · Result & limits"].map((label) => (
          <li key={label} className="rounded-xl border bg-card px-4 py-3 text-sm font-semibold shadow-[0_12px_28px_-24px_rgba(16,27,56,0.5)]">{label}</li>
        ))}
      </ol>
      <section aria-label="Use case and pain" className="pb-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">1 · Problem</p>
        <h2 className="text-3xl font-semibold tracking-tight">{study.useCase}</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{study.pain}</p>
      </section>
      <section aria-label="Solution" className="pb-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">2 · Solution</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">The solution</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2">
          {study.solution.map((step, i) => (
            <li key={step} className="feature-card rounded-2xl border bg-card p-6">
              <p className="font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
                Step {i + 1}
              </p>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-label="Proof and limits" className="grid gap-5 pb-14 md:grid-cols-2">
        <article className="rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">3 · Live proof</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Proof so far</h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            {study.proof.map((item) => (
              <li key={item} className="flex gap-2">
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">4 · Result & limits</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Not proven yet</h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            {study.notProven.map((item) => (
              <li key={item} className="flex gap-2">
                <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </article>
      </section>
      <section aria-label="Next step" className="pb-4">
        <div className="glass-cta bg-gradient-corporate rounded-3xl p-8 text-primary-foreground sm:p-10">
          <h2 className="text-3xl font-semibold tracking-tight">Next step</h2>
          <p className="mt-3 max-w-2xl leading-relaxed opacity-90">{study.next}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/case-studies">
                All case studies <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/use-cases">See use cases</Link>
            </Button>
          </div>
        </div>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
