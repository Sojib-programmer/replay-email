import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Globe,
  KeyRound,
  Layers,
  Mail,
  RotateCcw,
  ScrollText,
  Server,
  Webhook,
} from "lucide-react";

import { ArchitectureFlow } from "@/components/architecture-flow";
import { DashboardMock, Showcase } from "@/components/showcase";
import { AgentFlow, FeatureGrid, FinalCta, PublicPage } from "@/components/public-layout";
import { UseCaseCards } from "@/components/use-cases";
import { Reveal } from "@/components/reveal";
import { AutomationShowcase } from "@/components/automation-showcase";
import { BrandStack } from "@/components/brand-stack";
import { InteractalkBadge } from "@/components/interactalk-badge";
import { ProofWall } from "@/components/proof-wall";
import { WordmarkInline } from "@/components/logo";
import { VisionMission } from "@/components/vision-mission";
import { ScrollTable } from "@/components/scroll-table";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/hooks/use-origin";
import { ORGANIZATION, seo, SITE } from "@/lib/seo";
import { FAQS, PLANS } from "@/lib/site-content";

const description =
  "Replay runs the email behind a whole ecosystem of live products — sent from your own domain, with proof it arrived. Start free, $9 when you grow. No card to try.";

export const Route = createFileRoute("/")({
  head: () => ({
    ...seo("/", "Replay — Email from your domain, with proof it arrived", description),
    scripts: [
      {
        src: "https://www.interactalk.com/widget.js",
        async: true,
        "data-key":
          "wk_8b7ebe8e-7c37-4e20-afe0-763c729f17ba_516ce4aeb673c5db292073b928348b08",
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            ORGANIZATION,
            {
              "@type": "WebSite",
              "@id": `${SITE}/#website`,
              name: "Replay",
              alternateName: "replay.email",
              url: SITE,
              publisher: { "@id": `${SITE}/#organization` },
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Replay",
          alternateName: "replay.email",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Web",
          url: SITE,
          description,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: <Mail className="size-5" />,
    title: "HTTP API",
    body: "One endpoint to send email, authenticated by API key, with a verified-domain sender rule.",
  },
  {
    icon: <Server className="size-5" />,
    title: "SMTP submission",
    body: "Existing apps send unchanged: STARTTLS 587, username replay, password = API key. Self-host pack today; managed endpoint in provisioning.",
  },
  {
    icon: <Layers className="size-5" />,
    title: "Self-hosted architecture (roadmap)",
    body: "Managed sending is live today; the Docker self-host pack is in the repo (beta).",
  },
  {
    icon: <Activity className="size-5" />,
    title: "Queue and delivery processing",
    body: "Accepted mail is stored, queued and handed to the delivery engine for sending.",
  },
  {
    icon: <ScrollText className="size-5" />,
    title: "Email activity and observability",
    body: "A searchable log of every accepted email: sender, recipients, subject, body and status.",
  },
  {
    icon: <RotateCcw className="size-5" />,
    title: "Message replay and recovery",
    body: "Inspect a stored message and replay it after a failure instead of losing it.",
  },
  {
    icon: <KeyRound className="size-5" />,
    title: "API keys",
    body: "Create a key per environment. Keys are shown once and stored only as a hash.",
  },
  {
    icon: <Globe className="size-5" />,
    title: "Verified domains",
    body: "Prove a domain is yours with one TXT record before anything can be sent from it.",
  },
  {
    icon: <Webhook className="size-5" />,
    title: "Signed webhooks",
    body: "Every event is signed with HMAC-SHA256 so your endpoint can trust the sender.",
  },
];

function Index() {
  const origin = useOrigin();
  const snippet = `curl -X POST ${origin}/api/public/emails \\
  -H "Authorization: Bearer <redacted>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "from": "Acme <hello@acme.com>",
    "to": "ada@example.com",
    "subject": "Welcome aboard",
    "html": "<p>Glad you are here.</p>"
  }'`;
  return (
    <PublicPage wide mainClassName="home-glass-cards">
      <Reveal as="section" className="grid items-center gap-8 py-10 [&>*]:min-w-0 sm:gap-12 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold tracking-wide text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
            Your email. Your infrastructure. Your control.
          </p>
          <h1 className="mt-5 text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-[2.75rem]">
            Your product&rsquo;s email, sent from your domain — with{" "}
            <span className="text-gradient">proof it arrived.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/auth" search={{ mode: "signup" }}>
                Create free account <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/docs">Read docs</Link>
            </Button>
          </div>
          <ul aria-label="Pricing at a glance" className="mt-4 flex flex-wrap gap-1.5 text-[13px] font-medium text-muted-foreground">
            {[
              "Free trial · 200 emails · no card",
              "Launch $9/mo · 10,000",
              "Starter $19/mo · 50,000",
              "Growth $49/mo · 200,000",
            ].map((pill) => (
              <li key={pill} className="rounded-full border bg-card px-2.5 py-1">
                {pill}
              </li>
            ))}
          </ul>
        </div>
        <DashboardMock />
      </Reveal>

      <ProofWall />

      <Reveal as="section" aria-label="Email for AI agents" className="pb-4">
        <div className="glass-cta bg-gradient-corporate rounded-3xl p-7 text-primary-foreground sm:p-10">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase opacity-80">
            Email for AI agents · MCP + OAuth
          </p>
          <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance">
            Your AI agent can send email. You stay in control.
          </h2>
          <p className="mt-3 max-w-2xl leading-[1.7] opacity-90">
            Connect ChatGPT, Claude or your own agent. It sends from your verified domain, checks
            the delivery record and reports back — you approve the scopes, the quota and every real
            recipient. No key sharing, revoke any time.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/use-cases/ai-agents">
                See how agents use Replay <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/auth" search={{ mode: "signup" }}>
                Start free — no card
              </Link>
            </Button>
          </div>
        </div>
      </Reveal>

      {/* Guide pattern adapted from Think with Google's retail guide
          (27 Dec 2026): short intro, then numbered chapters a reader can
          jump into. Structure only — Replay words, Replay proof. */}
      <section aria-label="Explore the Replay guide" className="pb-4">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">The Replay guide</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance">
          Explore <WordmarkInline /> in three chapters
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          Product email usually sits in a rented black box: shared IPs, provider logs, per-message
          bills. Replay puts the domain, the log and the proof back with your team.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            {
              n: "1",
              title: "Send from your own domain",
              body: "Verify your domain once — SPF, DKIM and DMARC guided step by step — then send by API, MCP or mailbox.",
              to: "/docs" as const,
              cta: "Read the sending guide",
            },
            {
              n: "2",
              title: "See proof on every send",
              body: "Accepted, delivered, bounced or complained: every message stored in your log, with signed webhooks back to your app.",
              to: "/use-cases" as const,
              cta: "See it in practice",
            },
            {
              n: "3",
              title: "Grow without surprise bills",
              body: "Free trial with no card, then $9, $19 or $49 a month with a hard cap — sending pauses at the cap, never a surprise charge.",
              to: "/pricing" as const,
              cta: "See pricing",
            },
          ].map((c, i) => (
            <Reveal
              key={c.n}
              as="article"
              delay={i * 80}
              className="premium-card rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]"
            >
              <p aria-hidden="true" className="text-gradient text-4xl font-semibold tracking-tight">
                {c.n}
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
              <p className="mt-4 text-sm">
                <Link to={c.to} className="font-medium text-primary underline-offset-4 hover:underline">
                  {c.cta} <ArrowRight className="inline size-4 align-[-2px]" aria-hidden="true" />
                </Link>
              </p>
            </Reveal>
          ))}
        </div>
      </section>
      <Showcase snippet={snippet} />
      <Reveal as="section" aria-label="Capabilities" className="py-10 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Capabilities</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Built for developers who run their own stack
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          A developer-first alternative to hosted email APIs, designed to be operated by the team
          that sends the mail.
        </p>
        <div className="mt-10">
          <FeatureGrid items={FEATURES} />
        </div>
      </Reveal>

      <Reveal as="section" aria-label="Use cases" className="border-t border-border/60 py-10 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Use cases</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Email your product already needs to send
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          Sign-in codes, welcome email, orders, invoices, notifications, alerts and marketplace
          messages — sent from your verified domain, with a log and signed webhooks behind each one.
        </p>
        <div className="mt-10">
          <UseCaseCards />
        </div>
        <p className="mt-7 text-sm">
          <Link to="/use-cases" className="text-primary underline-offset-4 hover:underline">
            All use cases with flows and examples
          </Link>
        </p>
      </Reveal>

      <AutomationShowcase />
      <Reveal as="section" id="architecture" className="scroll-mt-24 border-t border-border/60 py-10 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Architecture</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Technical architecture
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          Your application calls the Replay API. Messages are validated, stored and queued, then
          handed to Amazon SES for managed delivery (Postal is the planned self-host engine, roadmap only). Webhooks report each
          state change back to your systems.
        </p>
        <div className="mt-8">
          <ArchitectureFlow />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Managed Replay delivers via Amazon SES from your verified domain; self-hosting (AGPL source public; Docker pack beta) would keep server and IP yours.{" "}
          <Link to="/self-hosting" className="text-primary underline-offset-4 hover:underline">
            Self-hosting roadmap
          </Link>
        </p>
      </Reveal>

      <Reveal as="section" aria-label="Comparison" className="border-t border-border/60 py-10 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Compare</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Hosted API vs <WordmarkInline />
        </h2>
        <div className="mt-8">
          <ScrollTable className="glass-panel rounded-2xl border" hint="Swipe to compare">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className="p-4">
                  {" "}
                </th>
                <th scope="col" className="p-4">
                  Hosted email API
                </th>
                <th scope="col" className="p-4">
                  <WordmarkInline />
                </th>
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              <tr className="border-b">
                <th scope="row" className="p-4 text-foreground">
                  Sending IP
                </th>
                <td className="p-4">Shared provider pools</td>
                <td className="p-4">Managed today; own IP is self-host roadmap</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="p-4 text-foreground">
                  Data & logs
                </th>
                <td className="p-4">Provider dashboard</td>
                <td className="p-4">Full message log you can inspect</td>
              </tr>
              <tr>
                <th scope="row" className="p-4 text-foreground">
                  Pricing
                </th>
                <td className="p-4">Per-message tiers</td>
                <td className="p-4">$0 trial, then $9/$19/$49 managed</td>
              </tr>
            </tbody>
          </table>
          </ScrollTable>
        </div>
      </Reveal>
      <Reveal as="section" className="py-10 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Pricing</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Pricing
        </h2>
        <p className="mt-3 leading-[1.7] text-muted-foreground">
          Start with a $0 managed free trial. Managed plans start at $9/month. Self-hosting is
          on the roadmap; AGPL source repo is public.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((p, i) => (
            <Reveal
              as="article"
              delay={i * 80}
              key={p.name}
              className={
                i === 2
                  ? "gradient-border premium-card rounded-2xl bg-card p-6 shadow-[0_20px_44px_-28px_rgba(99,91,255,0.55)]"
                  : "premium-card rounded-2xl border bg-card p-6 shadow-[0_1px_2px_rgba(16,27,56,0.05),0_16px_36px_-28px_rgba(16,27,56,0.4)]"
              }
            >
              <h3 className="font-semibold">{p.name}</h3>
              <p className="mt-2 text-3xl font-semibold">
                {p.price}{" "}
                <span className="text-sm font-normal text-muted-foreground">{p.period}</span>
              </p>
              <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-muted-foreground">
                {p.points.slice(0, 3).map((point) => (
                  <li key={point} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />{point}</li>
                ))}
              </ul>
              <Button asChild variant={i === 2 ? "default" : "outline"} className="mt-5 w-full">
                <Link to="/auth" search={{ mode: "signup", ...("plan" in p ? { plan: p.plan } : {}) }}>{p.cta}</Link>
              </Button>
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-sm">
          <Link to="/pricing" className="text-primary underline-offset-4 hover:underline">
            Full pricing details
          </Link>
        </p>
      </Reveal>

      <Reveal as="section" aria-label="Vision and mission" className="border-t border-border/60 py-10 sm:py-16">
        <VisionMission />
      </Reveal>

      <section className="py-10 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Frequently asked questions
        </h2>
        <div className="glass-panel mt-8 divide-y rounded-2xl border">
          {FAQS.slice(0, 4).map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex min-h-11 cursor-pointer items-center font-medium">{f.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 text-sm">
          <Link to="/faq" className="text-primary underline-offset-4 hover:underline">
            All questions
          </Link>
        </p>
      </section>
      <BrandStack />
      <AgentFlow />
      <FinalCta />
      <InteractalkBadge />
    </PublicPage>
  );
}
