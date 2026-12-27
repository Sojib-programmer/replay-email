import { Link, createFileRoute } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { ScrollTable } from "@/components/scroll-table";
import { WordmarkInline } from "@/components/logo";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Replay vs Resend, SendGrid, Postmark, Mailgun and Amazon SES: pricing checked December 2026, self-hosting, control, data ownership and who each service is best for.";

const FAQS = [
  {
    q: "Which email API is cheapest?",
    a: "At low volume, free tiers from Resend, Postmark and Mailgun cost $0. At scale, Amazon SES à la carte at $0.10 per 1,000 emails is usually the cheapest route at scale. Replay self-hosting is on the roadmap and not available yet, so it is not a price you can use today.",
  },
  {
    q: "Which service gives the most control?",
    a: "Managed Replay today: your verified domain, message log and signed webhooks. Full server/IP control is the self-host Docker roadmap; AGPL source public. Hosted APIs run on provider infrastructure.",
  },
  {
    q: "When is a hosted API the better choice?",
    a: "When you want to send today with no server operations, need mature deliverability tooling, or send marketing campaigns. Resend, Postmark, SendGrid and Mailgun win on time-to-first-email.",
  },
  {
    q: "Is Replay a drop-in replacement for Resend or SendGrid?",
    a: "Replay covers the transactional core — HTTP API, API keys, verified domains, signed webhooks and an email log — managed today (self-hosting on the roadmap). It does not offer marketing campaign tooling.",
  },
] as const;

export const Route = createFileRoute("/compare")({
  head: () => ({
    ...seo("/compare", "Replay vs Resend, SendGrid, Postmark, Mailgun & SES — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
        ]),
      ),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    ],
  }),
  component: Page,
});

const PROVIDERS = [
  {
    name: "Replay",
    pricing:
      "Free trial $0 (200 emails); Launch $9/mo (10,000 emails, built for South Asia startups), Managed Starter $19/mo (50,000), Growth $49/mo (200,000), monthly hard cap, no overage charge, 30-day free trial (200 emails total maximum per customer, no card, verified domain required, one per workspace/domain)",
    selfHost: "Roadmap — public install pack not released yet; managed live today",
    control: "Managed: your verified domain + log; own server/IP is self-host Docker roadmap; AGPL source public",
    bestFor: "Teams that want managed sending today, ownership path on the roadmap",
    strengths: [
      "Verified-domain sending with full message log",
      "Flat plan pricing: $9/10k, $19/50k, $49/200k",
      "Message log with replay and recovery",
      "MCP server: your AI agent connects and tests for you",
      "Atomic idempotency + SSRF-guarded signed webhooks",
      "Tiered rate limits (30–600/min) and local BDT payment (bKash/Nagad)",
      "Paid forwarding aliases to your Gmail (concierge pilot, managed setup)",
    ],
    weaknesses: [
      "Public self-host pack not released yet",
      "Smaller ecosystem than hosted incumbents",
      "Forwarding/receiving are concierge pilots, not self-serve toggles",
    ],
  },
  {
    name: "Resend",
    pricing: "Free 3,000/mo (100/day); Pro $20/mo for 50,000",
    selfHost: "No — hosted only",
    control: "Provider infrastructure and IPs",
    bestFor: "Developers who want the fastest modern DX",
    strengths: [
      "Excellent developer experience and docs",
      "Generous free tier",
      "React Email ecosystem",
    ],
    weaknesses: ["No self-hosting or data ownership", "Per-message cost grows with volume"],
  },
  {
    name: "SendGrid",
    pricing: "Trial 100/day; Essentials from $19.95/mo",
    selfHost: "No — hosted only",
    control: "Provider infrastructure and IPs",
    bestFor: "Marketing + transactional email in one platform",
    strengths: [
      "Mature campaign and automation tooling",
      "Large-scale sending infrastructure",
      "Deep analytics",
    ],
    weaknesses: [
      "Heavier product and pricing tiers",
      "No self-hosting; support quality varies by plan",
    ],
  },
  {
    name: "Postmark",
    pricing: "Free 100/mo; $15/mo for 10,000",
    selfHost: "No — hosted only",
    control: "Provider infrastructure and IPs",
    bestFor: "Transactional email where speed and support matter",
    strengths: [
      "Fast, reliable transactional delivery",
      "Strong support reputation",
      "Clean, focused product",
    ],
    weaknesses: ["Transactional only — no marketing", "No self-hosting; smaller free tier"],
  },
  {
    name: "Mailgun",
    pricing: "Free 100/day; $15/mo for 10,000",
    selfHost: "No — hosted only",
    control: "Provider infrastructure and IPs",
    bestFor: "API-first sending with validation and routing",
    strengths: [
      "Powerful APIs, validation and inbound routing",
      "Good deliverability tooling",
      "Flexible plans",
    ],
    weaknesses: ["No self-hosting", "Interface and pricing can feel complex"],
  },
  {
    name: "Amazon SES",
    pricing: "$0.10 per 1,000 à la carte; Essentials $0.16 per 1,000",
    selfHost: "No — AWS hosted",
    control: "AWS infrastructure; your AWS account and data",
    bestFor: "High volume at the lowest per-message price",
    strengths: ["Cheapest hosted per-message pricing", "Scales inside AWS", "No monthly minimum"],
    weaknesses: [
      "Bare-bones DX; you build logs, templates and tooling",
      "Sandbox approval and AWS complexity",
    ],
  },
] as const;

const ROWS: { label: string; values: string[] }[] = [
  { label: "Pricing (checked Dec 2026)", values: PROVIDERS.map((p) => p.pricing) },
  { label: "Self-hosting", values: PROVIDERS.map((p) => p.selfHost) },
  { label: "IP & data control", values: PROVIDERS.map((p) => p.control) },
  {
    label: "HTTP API + signed webhooks",
    values: ["Yes", "Yes", "Yes", "Yes", "Yes", "API yes; events via SNS"],
  },
  {
    label: "Marketing campaigns",
    values: ["No — transactional focus", "Broadcasts", "Yes", "No", "Yes", "No"],
  },
  { label: "Best for", values: PROVIDERS.map((p) => p.bestFor) },
];

const TRADITIONAL: { label: string; traditional: string; replay: string }[] = [
  {
    label: "Setup time",
    traditional:
      "Days of reading docs, wiring DNS, keys and webhooks by hand — or paying a developer to do it.",
    replay:
      "Copy one prompt into your AI agent: it reads our docs, connects over MCP, sends one test and reports the result. You verify the domain and approve — minutes of your time, not days. (Agent still cannot verify domains or mint keys for you.)",
  },
  {
    label: "AI-agent connect",
    traditional: "Manual integration; your agent guesses endpoints from training data.",
    replay:
      "Live MCP server (send_email, list_emails, get_email, list_domains, list_suppressions) with OAuth-scoped permissions, the same verified-domain rule, trial cap and rate limit as the HTTP API — no extra powers, and a copy-paste prompt that forces a test send and approval before real users.",
  },
  {
    label: "Your own domain",
    traditional:
      "Send from the provider's domain or shared IPs; your brand and reputation sit inside their system.",
    replay:
      "Send from your verified domain (dedicated subdomain, SPF/DKIM/DMARC, custom MAIL FROM). Your verified domain and message log stay visible to you on managed Replay today; self-hosting is on the roadmap.",
  },
  {
    label: "Inbound mail (hello@, team@)",
    traditional:
      "Buy Google Workspace seats per address, or juggle a separate forwarding service and its DNS.",
    replay:
      "Paid plans add forwarding aliases to the Gmail you already read (Launch 2, Starter 5, Growth 25) as a concierge pilot — we set it up with you, it is not self-serve yet — no extra seats. Honest limits: aliases not mailboxes, no catch-all or reply-from in phase 1, reserved names such as support@ and billing@ are not available as aliases, and not on the free trial.",
  },
  {
    label: "Trying it",
    traditional: "Card up front, sales call, or a sandbox that never touches your real domain.",
    replay:
      "30-day free trial, 200 recipients total, no card, on your verified domain. Pay by card, invoice or local payment, with the exact total shown before you pay.",
  },
  {
    label: "Day-to-day work",
    traditional:
      "Bounce hunting across dashboards, support tickets to see your own logs, per-message bills that grow with you.",
    replay:
      "One log for every send, SSRF-guarded signed webhooks for delivered/bounced/complained with a dead-letter circuit breaker, automatic suppressions, atomic idempotent retries (24-hour window, no double-send on client retry) — and flat plan pricing ($9/10k, $19/50k, $49/200k) instead of per-message creep.",
  },
  {
    label: "Business benefit",
    traditional: "Email is a rented black box; switching means re-verifying and re-warming from zero.",
    replay:
      "Own the asset: domain reputation, data and logs compound in your business, your team answers from hello@ in Gmail, and your AI agent does the integration busywork. Trade-off: smaller ecosystem and you (or we, managed) run the stack.",
  },
];

function Page() {
  return (
    <PublicPage wide>
      <PageHero
        eyebrow="Compare"
        title="Replay vs the hosted email APIs"
        lead={`${d} No ratings, no sponsored rankings — strengths, weaknesses and where competitors win.`}
      />

      <ScrollTable className="rounded-2xl border bg-card shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]" hint="Swipe to compare all providers">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th scope="col" className="p-4 font-semibold">
                {" "}
              </th>
              {PROVIDERS.map((p) => (
                <th
                  key={p.name}
                  scope="col"
                  className={`p-4 font-semibold tracking-tight ${p.name === "Replay" ? "text-primary" : ""}`}
                >
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-b last:border-0 align-top">
                <th scope="row" className="p-4 font-medium whitespace-nowrap">
                  {row.label}
                </th>
                {row.values.map((v, i) => (
                  <td
                    key={PROVIDERS[i]?.name ?? i}
                    className={`p-4 leading-relaxed text-muted-foreground ${i === 0 ? "font-medium text-foreground" : ""}`}
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollTable>
      <p className="mt-3 text-xs text-muted-foreground">
        Competitor pricing checked December 2026 from public pricing pages; plans and limits change
        — verify before you buy.
      </p>

      <h2 className="mt-14 text-3xl font-semibold tracking-tight">
        Traditional setup vs <WordmarkInline />
      </h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
        Where the time and money actually go — and where Replay does not help yet. No invented
        savings percentages: judge the workflow difference yourself.
      </p>
      <div className="mt-6">
        <ScrollTable className="rounded-2xl border bg-card shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]" hint="Swipe to compare">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th scope="col" className="p-4 font-semibold">
                {" "}
              </th>
              <th scope="col" className="p-4 font-semibold tracking-tight">
                Traditional
              </th>
              <th scope="col" className="p-4 font-semibold tracking-tight text-primary">
                <WordmarkInline />
              </th>
            </tr>
          </thead>
          <tbody>
            {TRADITIONAL.map((row) => (
              <tr key={row.label} className="border-b last:border-0 align-top">
                <th scope="row" className="p-4 font-medium whitespace-nowrap">
                  {row.label}
                </th>
                <td className="p-4 leading-relaxed text-muted-foreground">{row.traditional}</td>
                <td className="p-4 leading-relaxed font-medium text-foreground">{row.replay}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </ScrollTable>
      </div>

      <h2 className="mt-14 text-3xl font-semibold tracking-tight">Strengths and weaknesses</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {PROVIDERS.map((p) => (
          <article key={p.name} className="rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)] transition hover:-translate-y-0.5 hover:border-primary/30">
            <h3 className="text-lg font-semibold tracking-tight">{p.name}</h3>
            <p className="mt-1 text-sm font-medium text-primary">Best for: {p.bestFor}</p>
            <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-muted-foreground">
              {p.strengths.map((s) => (
                <li key={s} className="flex gap-2">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  {s}
                </li>
              ))}
              {p.weaknesses.map((s) => (
                <li key={s} className="flex gap-2">
                  <Minus aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
                  {s}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className="mt-14 rounded-2xl border bg-card p-7 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
        <h2 className="text-2xl font-semibold tracking-tight">The honest verdict</h2>
        <div className="mt-4 grid gap-4 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Choose a hosted API</strong> if you want to send
            today with zero operations: Resend for developer experience, Postmark for focused
            transactional reliability, SendGrid for marketing plus transactional, Mailgun for API
            depth, and Amazon SES for raw per-message cost at volume. They win on maturity,
            deliverability teams and time-to-first-email.
          </p>
          <p>
            <strong className="text-foreground">Choose Replay</strong> if owning the stack matters
            more: managed sending through Amazon SES is live today with your domain, your message
            data and logs, while the self-host path (your server, your sending IP and reputation)
            is roadmap — the AGPL source is public, the tested Docker install pack is not released
            yet.
          </p>
          <p>
            Start with the{" "}
            <Link to="/product" className="text-primary underline-offset-4 hover:underline">
              product overview
            </Link>
            , read the{" "}
            <Link
              to="/guides/self-hosted-email"
              className="text-primary underline-offset-4 hover:underline"
            >
              self-hosted email guide
            </Link>
            , or check{" "}
            <Link to="/pricing" className="text-primary underline-offset-4 hover:underline">
              Replay pricing
            </Link>
            .
          </p>
        </div>
      </section>

      <h2 className="mt-14 text-3xl font-semibold tracking-tight">Frequently asked questions</h2>
      <div className="mt-6 divide-y rounded-2xl border bg-card">
        {FAQS.map((f) => (
          <details key={f.q} className="group p-5">
            <summary className="cursor-pointer font-medium tracking-tight">{f.q}</summary>
            <p className="mt-2 leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Start free trial</Link></Button>
        <Button asChild size="lg" variant="outline"><Link to="/pricing">See pricing</Link></Button>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
