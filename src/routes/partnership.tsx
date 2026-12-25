import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Blocks,
  Handshake,
  Network,
  PlugZap,
  UserRoundPlus,
  type LucideIcon,
} from "lucide-react";
import { IconChip } from "@/components/icon-chip";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Partner with Replay: technology, integration, agency and reseller, and referral partnerships for the managed transactional email API (self-hosting on the roadmap).";

export const Route = createFileRoute("/partnership")({
  head: () => ({
    ...seo("/partnership", "Partnership — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Partnership", path: "/partnership" },
        ]),
      ),
    ],
  }),
  component: Page,
});

const TYPES: { icon: LucideIcon; title: string; body: string; points: string[] }[] = [
  {
    icon: Blocks,
    title: "Technology partnership",
    body: "Build on Replay's managed API and webhooks today (self-hosting on the roadmap), or bundle Replay into your platform.",
    points: [
      "API and webhook integration support",
      "Self-hosting deployment guidance (roadmap pack)",
      "Joint technical documentation",
    ],
  },
  {
    icon: PlugZap,
    title: "Integration partnership",
    body: "Connect Replay to the tools your customers already use — CRMs, billing, monitoring and automation.",
    points: [
      "Connector and workflow integrations",
      "Signed webhook event mapping",
      "Listed integration documentation",
    ],
  },
  {
    icon: Network,
    title: "Agency & reseller partnership",
    body: "Offer managed email infrastructure to your clients under your own service, with Replay as your email partner.",
    points: [
      "Managed workspace setup for clients",
      "Your brand, your client relationship",
      "Commercial terms agreed per partner",
    ],
  },
  {
    icon: UserRoundPlus,
    title: "Referral partnership",
    body: "Introduce teams that need to own their sending stack and earn recognition for qualified referrals.",
    points: [
      "Simple introduction process",
      "Referral terms agreed in writing",
      "No exclusivity required",
    ],
  },
];

const PROCESS = [
  {
    title: "Tell us about your fit",
    body: "Contact us with your partnership type, audience and what you want to build or offer.",
  },
  {
    title: "Agree scope and terms",
    body: "We agree the integration, commercial and support terms in writing before anything launches.",
  },
  {
    title: "Build and launch together",
    body: "Integrate against the API and documentation, verify sending end to end, then announce to your audience.",
  },
] as const;

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Partnership" title="Partner with Replay" lead={d} />

      <div className="grid gap-5 sm:grid-cols-2">
        {TYPES.map((t) => (
          <article key={t.title} className="feature-card rounded-2xl border bg-card p-6">
            <IconChip className="icon-tile size-11 rounded-xl [&_svg]:size-5">
              <t.icon />
            </IconChip>
            <h2 className="mt-5 text-2xl font-semibold tracking-tight">{t.title}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t.body}</p>
            <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-muted-foreground">
              {t.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <ArrowRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  {p}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section aria-label="Partnership process" className="py-14">
        <h2 className="text-3xl font-semibold tracking-tight">How partnering works</h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {PROCESS.map((s, i) => (
            <li key={s.title} className="glass-card rounded-3xl border p-7">
              <p className="font-mono text-sm font-bold tracking-[0.22em] text-primary">
                STEP {i + 1}
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="glass-cta bg-gradient-corporate rounded-3xl p-8 text-primary-foreground sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.22em] uppercase opacity-90">
              <Handshake aria-hidden="true" className="size-4" /> Start the conversation
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance">
              Build email infrastructure your customers own
            </h2>
            <p className="mt-3 leading-relaxed opacity-90">
              Tell us which partnership fits, or create an account and explore the API first.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/contact">Contact us</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link to="/auth" search={{ mode: "signup" }}>
                Create account
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="Startup partnership" className="border-t border-border/60 py-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Startup partnership</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Startups: setup help, honest credits</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
          Agreed in writing per startup — no invented logos. Credits only after verified domain, KYC review and one delivered test.
          Live pilot: 5,000 emails/month free for a capped first cohort of 50 startups (SES cost about $0.50 per startup/month at $0.10/1,000; cohort ceiling about $25/month), 150/day cap, verified domain + KYC review. Eligible startups can apply for managed setup help and a Starter-period credit review
          after a verified domain and one delivered test. Case-study eligibility only after real
          sending proof, with your written approval and honest status.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ["Eligibility", "Real product, verified sending domain, transactional use only. One workspace per startup."],
            ["Abuse limits", "Trial cap, rate limits and suppressions apply. No cold outreach, purchased lists or duplicate trials."],
            ["Terms", "Credits, setup scope and case-study use agreed in writing before anything is granted or published."],
          ].map(([t,b]) => (
            <article key={t} className="rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
              <h3 className="font-semibold tracking-tight">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b}</p>
            </article>
          ))}
        </div>
        <form className="mt-8 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-2" action="/contact" method="get">
          <label className="grid gap-1.5 text-sm font-medium">Startup name
            <input name="startup" autoComplete="organization" required className="min-h-11 rounded-lg border bg-background px-3 text-[16px]" placeholder="Your startup" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Work email
            <input name="email" type="email" autoComplete="email" required className="min-h-11 rounded-lg border bg-background px-3 text-[16px]" placeholder="you@startup.com" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">What will you send?
            <textarea name="use" required rows={3} className="rounded-lg border bg-background px-3 py-2" placeholder="Welcome, receipts, sign-in codes…" />
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" size="lg">Apply via contact</Button>
            <p className="mt-2 text-xs text-muted-foreground">Opens the contact page with your details — nothing is granted until agreed in writing.</p>
          </div>
        </form>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
