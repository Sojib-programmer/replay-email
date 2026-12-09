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

import { CodeBlock } from "@/components/code-block";
import { CtaBand, FeatureGrid, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/hooks/use-origin";
import { seo, SITE } from "@/lib/seo";
import { FAQS, PLANS } from "@/lib/site-content";

const description =
  "Self-hosted transactional email infrastructure for developers who want control over their sending stack. Your email. Your infrastructure. Your control.";

export const Route = createFileRoute("/")({
  head: () => ({
    ...seo("/", "Replay.email — The email API you own", description),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Replay.email",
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
    title: "SMTP submission",
    body: "Send from existing apps over SMTP credentials, alongside the HTTP API.",
    planned: true,
  },
  {
    icon: <Layers className="size-5" />,
    title: "Self-hosted architecture",
    body: "Run the app, database and mail engine on infrastructure you control. Open-source release planned.",
    planned: true,
  },
  {
    icon: <Activity className="size-5" />,
    title: "Queue and delivery processing",
    body: "Accepted mail is stored, queued and handed to the delivery engine; Postal connection is in progress.",
    planned: true,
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
    planned: true,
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

const ARCH = [
  "Your app",
  "Replay HTTP API",
  "Queue + email log",
  "Postal (self-hosted)",
  "Recipient inbox",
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
      <section className="grid items-center gap-12 py-16 lg:grid-cols-2">
        <div>
          <p className="font-mono text-xs tracking-widest text-primary uppercase">
            replay.email · under development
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
            Implemented today: HTTP API, API keys, verified domains, signed webhooks, email log.
            Planned items are labelled.
          </p>
        </div>
        <CodeBlock code={snippet} title="POST /api/public/emails" />
      </section>

      <section aria-label="Capabilities" className="py-8">
        <h2 className="text-3xl font-semibold">Built for developers who run their own stack</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          A developer-first alternative to hosted email APIs, designed to be operated by the team
          that sends the mail.
        </p>
        <div className="mt-8">
          <FeatureGrid items={FEATURES} />
        </div>
      </section>

      <section id="architecture" className="scroll-mt-24 py-14">
        <h2 className="text-3xl font-semibold">Technical architecture</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Your application calls the Replay API. Messages are validated, stored and queued, then
          handed to a self-hosted mail engine such as Postal for delivery. Webhooks report each
          state change back to your systems.
        </p>
        <ol className="mt-8 flex flex-col items-stretch gap-2 md:flex-row md:items-center">
          {ARCH.map((step, i) => (
            <li key={step} className="flex items-center gap-2 md:flex-1">
              <span className="flex-1 rounded-xl border bg-card px-4 py-3 text-center text-sm font-medium shadow-[0_1px_2px_rgba(16,27,56,0.04)]">
                {step}
              </span>
              {i < ARCH.length - 1 ? (
                <ArrowRight
                  aria-hidden
                  className="size-4 shrink-0 rotate-90 text-primary md:rotate-0"
                />
              ) : null}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Delivery through Postal is being connected; until it is live, accepted mail is stored and
          reported as queued.{" "}
          <Link to="/self-hosting" className="text-primary underline-offset-4 hover:underline">
            How self-hosting works
          </Link>
        </p>
      </section>

      <section className="py-8">
        <h2 className="text-3xl font-semibold">Pricing preview</h2>
        <p className="mt-2 text-muted-foreground">
          Community Self-hosted is proposed at $0 software price; you provide infrastructure.
          Managed plans are planned and not purchasable.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p, i) => (
            <article
              key={p.name}
              className={
                i === 1 ? "gradient-border rounded-xl p-5" : "rounded-xl border bg-card p-5"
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

      <section className="py-14">
        <h2 className="text-3xl font-semibold">Frequently asked questions</h2>
        <div className="mt-6 divide-y rounded-xl border bg-card">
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
      <CtaBand />
    </PublicPage>
  );
}
