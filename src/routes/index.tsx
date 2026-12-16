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
import { FeatureGrid, FinalCta, PublicPage } from "@/components/public-layout";
import { UseCaseCards } from "@/components/use-cases";
import { VisionMission } from "@/components/vision-mission";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/hooks/use-origin";
import { ORGANIZATION, seo, SITE } from "@/lib/seo";
import { FAQS, PLANS } from "@/lib/site-content";

const description =
  "Self-hosted transactional email infrastructure for developers who want control over their sending stack. Your email. Your infrastructure. Your control.";

export const Route = createFileRoute("/")({
  head: () => ({
    ...seo("/", "Replay — The email API you own", description),
    scripts: [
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
          operatingSystem: "Self-hosted",
          url: SITE,
          description,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/PreOrder",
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
    title: "SMTP submission (roadmap)",
    body: "SMTP sending from existing apps is on the roadmap, not available yet — the HTTP API is live today.",
  },
  {
    icon: <Layers className="size-5" />,
    title: "Self-hosted architecture",
    body: "Run the app, database and mail engine on infrastructure you control.",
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
    <PublicPage wide>
      <section className="grid items-center gap-12 py-16 [&>*]:min-w-0 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div>
          <p className="font-mono text-xs tracking-widest text-primary uppercase">
            Replay · Your email. Your infrastructure. Your control.
          </p>
          <h1 className="mt-4 text-5xl leading-[1.02] font-semibold text-balance sm:text-6xl">
            The email API <span className="text-gradient">you own.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/docs">
                Explore documentation <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#architecture">View architecture</a>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            HTTP API, API keys, verified domains, signed webhooks and a full email log.
          </p>
        </div>
        <DashboardMock />
      </section>

      <Showcase snippet={snippet} />
      <section aria-label="Capabilities" className="reveal py-14 sm:py-20">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Built for developers who run their own stack
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          A developer-first alternative to hosted email APIs, designed to be operated by the team
          that sends the mail.
        </p>
        <div className="mt-10">
          <FeatureGrid items={FEATURES} />
        </div>
      </section>

      <section aria-label="Use cases" className="reveal border-t border-border/60 py-14 sm:py-20">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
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
      </section>

      <section id="architecture" className="scroll-mt-24 border-t border-border/60 py-14 sm:py-20">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Technical architecture
        </h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
          Your application calls the Replay API. Messages are validated, stored and queued, then
          handed to Amazon SES for managed delivery (Postal is the self-hosted path). Webhooks report each
          state change back to your systems.
        </p>
        <div className="mt-8">
          <ArchitectureFlow />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Managed Replay delivers via Amazon SES from your verified domain; self-hosting Postal keeps server and IP yours.{" "}
          <Link to="/self-hosting" className="text-primary underline-offset-4 hover:underline">
            How self-hosting works
          </Link>
        </p>
      </section>

      <section aria-label="Comparison" className="border-t border-border/60 py-14 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Hosted API vs Replay
        </h2>
        <div className="glass-panel mt-8 overflow-x-auto rounded-2xl border">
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
                  Replay
                </th>
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              <tr className="border-b">
                <th scope="row" className="p-4 text-foreground">
                  Sending IP
                </th>
                <td className="p-4">Shared provider pools</td>
                <td className="p-4">Your server, your IP reputation</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="p-4 text-foreground">
                  Data & logs
                </th>
                <td className="p-4">Provider dashboard</td>
                <td className="p-4">Your database, full message log</td>
              </tr>
              <tr>
                <th scope="row" className="p-4 text-foreground">
                  Pricing
                </th>
                <td className="p-4">Per-message tiers</td>
                <td className="p-4">$0 self-hosted software</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section className="py-14 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Pricing
        </h2>
        <p className="mt-3 leading-[1.7] text-muted-foreground">
          Community Self-hosted is $0 software; you provide infrastructure. Managed plans start at
          $19/month.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p, i) => (
            <article
              key={p.name}
              className={
                i === 1
                  ? "gradient-border glass-card rounded-xl p-5"
                  : "glass-card rounded-xl border p-5"
              }
            >
              <h3 className="font-semibold">{p.name}</h3>
              <p className="mt-2 text-3xl font-semibold">
                {p.price}{" "}
                <span className="text-sm font-normal text-muted-foreground">{p.period}</span>
              </p>
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link to="/early-access">{p.cta}</Link>
              </Button>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm">
          <Link to="/pricing" className="text-primary underline-offset-4 hover:underline">
            Full pricing details
          </Link>
        </p>
      </section>

      <section
        aria-label="Vision and mission"
        className="reveal border-t border-border/60 py-14 sm:py-16"
      >
        <VisionMission />
      </section>

      <section className="py-14 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Frequently asked questions
        </h2>
        <div className="glass-panel mt-8 divide-y rounded-2xl border">
          {FAQS.slice(0, 4).map((f) => (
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
      <FinalCta />
    </PublicPage>
  );
}
