import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Globe,
  KeyRound,
  Mail,
  ScrollText,
  Webhook,
} from "lucide-react";

import { ArchitectureFlow } from "@/components/architecture-flow";
import { DashboardMock, Showcase } from "@/components/showcase";
import { AgentFlow, FeatureGrid, FinalCta, PublicPage } from "@/components/public-layout";
import { UseCaseCards } from "@/components/use-cases";
import { Reveal } from "@/components/reveal";
import { AutomationShowcase } from "@/components/automation-showcase";
import { BrandStack } from "@/components/brand-stack";
import { ProofWall } from "@/components/proof-wall";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/hooks/use-origin";
import { ORGANIZATION, seo, SITE } from "@/lib/seo";
import { FAQS, PLANS } from "@/lib/site-content";

const description =
  "Send transactional email from your domain. Inspect message history, track delivery events, and connect signed webhooks to your app.";

export const Route = createFileRoute("/")({
  head: () => ({
    ...seo("/", "Replay — Transactional email, with delivery visibility", description),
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
    <PublicPage wide>
      <Reveal as="section" className="grid items-center gap-8 py-12 [&>*]:min-w-0 sm:gap-12 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold tracking-wide text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
            Your domain. Your messages. Your visibility.
          </p>
          <h1 className="mt-5 text-4xl leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
            Email from your domain. <span className="text-gradient">Clarity on every send.</span>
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
          <p className="mt-4 text-sm text-muted-foreground">
            200 emails · 30-day free trial · No card required. Plans from $9/month.
          </p>
        </div>
        <DashboardMock />
      </Reveal>

      <ProofWall />

      <Showcase snippet={snippet} />
      <Reveal as="section" aria-label="Capabilities" className="py-14 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Capabilities</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Everything behind a transactional send
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          Send, inspect, and respond to delivery events from one workspace.
        </p>
        <div className="mt-10">
          <FeatureGrid items={FEATURES} />
        </div>
      </Reveal>

      <Reveal as="section" aria-label="Use cases" className="border-t border-border/60 py-14 sm:py-20">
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
      <Reveal as="section" id="architecture" className="scroll-mt-24 border-t border-border/60 py-14 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Architecture</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          How a message moves
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          Your application calls the Replay API. Messages are validated, stored and queued, then
          sent through the managed delivery service. Signed webhooks bring delivery events back to your app.
        </p>
        <details className="mt-6 rounded-2xl border bg-card p-5">
          <summary className="cursor-pointer font-semibold">Explore the delivery flow</summary>
          <div className="mt-5"><ArchitectureFlow /></div>
        </details>
        <p className="mt-4 text-sm text-muted-foreground">
          Managed delivery uses Amazon SES. SMTP and the Docker self-host pack are not available yet.{" "}
          <Link to="/self-hosting" className="text-primary underline-offset-4 hover:underline">
            Self-hosting roadmap
          </Link>
        </p>
      </Reveal>

      <Reveal as="section" className="py-14 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Pricing</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
          Start small. Scale when you need to.
        </h2>
        <p className="mt-3 leading-[1.7] text-muted-foreground">
          Start with 200 emails over 30 days. Choose a monthly plan when you need more volume. No surprise overage charges.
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

      <section className="py-14 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Frequently asked questions
        </h2>
        <div className="glass-panel mt-8 divide-y rounded-2xl border">
          {FAQS.filter((f) => /available today|free trial|managed plan|API keys/.test(f.q)).map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="cursor-pointer font-medium">{f.q}</summary>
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
    </PublicPage>
  );
}
