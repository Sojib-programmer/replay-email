import { Link, createFileRoute } from "@tanstack/react-router";
import { Building2, UserRound } from "lucide-react";
import { IconChip } from "@/components/icon-chip";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { VisionMission } from "@/components/vision-mission";
import { WordmarkInline } from "@/components/logo";
import { ORGANIZATION, jsonLd, seo } from "@/lib/seo";

const d =
  "About Replay: launched 10 December 2026, the managed transactional email API (open-source AGPL repo public; Docker self-host pack on the roadmap). A MarketSync Global product, founded by Sojib Ahmmed.";
export const Route = createFileRoute("/about")({
  head: () => ({
    ...seo("/about", "About — Replay", d),
    scripts: [jsonLd({ "@context": "https://schema.org", ...ORGANIZATION })],
  }),
  component: Page,
});

function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="About" title="Email infrastructure you own" lead={d} />
      <div className="grid gap-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          <strong className="text-foreground">Replay</strong> launched on{" "}
          <strong className="text-foreground">10 December 2026</strong> as a developer-first
          alternative to hosted transactional email APIs. The goal is simple: organizations should
          be able to operate their own sending stack through an HTTP API, observability and message
          recovery, instead of renting every part of it.
        </p>
      </div>

      <section aria-label="Vision and mission" className="py-8">
        <VisionMission />
      </section>

      <div className="grid gap-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">What <WordmarkInline /> does</h2>
        <p>
          The platform provides an HTTP API, API keys, verified domains, signed webhooks and an
          email log and suppressions. SMTP submission, templates and team features are roadmap,
          not live yet. Managed sending runs through Amazon SES today; self-hosting (your sending
          IP and infrastructure under your control) is roadmap — AGPL source public, tested Docker
          pack not released yet.
        </p>
      </div>

      <section aria-label="Company and founder" className="grid gap-5 py-8 md:grid-cols-2">
        <article className="feature-card glass-card rounded-3xl border p-7">
          <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
            <Building2 />
          </IconChip>
          <p className="mt-5 font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
            Company
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">MarketSync Global</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Replay is a product of MarketSync Global, the company behind this site, its
            documentation and its product standards.
          </p>
          <p className="mt-4 text-sm">
            <a
              href="https://marketsyncglobal.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              marketsyncglobal.com
            </a>
          </p>
        </article>
        <article className="feature-card glass-card rounded-3xl border p-7">
          <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
            <UserRound />
          </IconChip>
          <p className="mt-5 font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
            Founder
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Sojib Ahmmed</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Founder &amp; CEO of MarketSync Global and founder of Replay, launched 10 December 2026.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a
              href="https://sojibahmmed.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              sojibahmmed.com
            </a>
            <a
              href="https://github.com/Sojib-programmer"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              github.com/Sojib-programmer
            </a>
          </p>
        </article>
      </section>

      <div className="grid gap-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Trust and policies</h2>
        <p>
          Read our{" "}
          <Link to="/security" className="text-primary underline-offset-4 hover:underline">
            security
          </Link>
          ,{" "}
          <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
            privacy
          </Link>
          ,{" "}
          <Link to="/terms" className="text-primary underline-offset-4 hover:underline">
            terms
          </Link>{" "}
          and{" "}
          <Link to="/acceptable-use" className="text-primary underline-offset-4 hover:underline">
            acceptable use
          </Link>{" "}
          pages, or{" "}
          <Link to="/contact" className="text-primary underline-offset-4 hover:underline">
            contact us
          </Link>
          .
        </p>
        <p>Your email. Your infrastructure. Your control.</p>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
