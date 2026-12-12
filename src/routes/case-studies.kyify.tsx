import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  Crosshair,
  Flame,
  Heart,
  MailCheck,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "How Kyify evaluated Replay as a strict outsider, set a dedicated tx.kyify.com sending subdomain with DKIM, SPF, DMARC and MAIL FROM, and sent its first pilot email — real numbers, honest limits, ecosystem disclosure.";

export const Route = createFileRoute("/case-studies/kyify")({
  head: () => ({
    ...seo("/case-studies/kyify", "Kyify case study — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Case studies", path: "/case-studies/kyify" },
          { name: "Kyify", path: "/case-studies/kyify" },
        ]),
      ),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: "Kyify sends its first pilot email through Replay",
        description: d,
        datePublished: "2026-12-12",
        dateModified: "2026-12-12",
        author: { "@type": "Organization", name: "Replay", url: "https://replay.email" },
        publisher: { "@type": "Organization", name: "MarketSync Global" },
        mainEntityOfPage: "https://replay.email/case-studies/kyify",
      }),
    ],
  }),
  component: Page,
});

const SNAPSHOT = [
  { value: "1", label: "Pilot email sent from tx.kyify.com" },
  { value: "3", label: "Production emails sent in total" },
  { value: "Delivered", label: "Pilot status — SNS delivery event recorded" },
  { value: "41/41", label: "Automated tests passing" },
] as const;

const LENS = [
  {
    icon: <Flame aria-hidden="true" className="size-5" />,
    title: "The pain moment",
    body: "A verification product lives or dies on one email: the invitation link. If it lands in spam, arrives late, or never arrives, the customer cannot start — and blames Kyify, not the mail provider. Until 11 December 2026 Replay had a live site, dashboard, API and SES production access, but zero proven sends. An unproven sending path is not a product.",
  },
  {
    icon: <AlertTriangle aria-hidden="true" className="size-5" />,
    title: "The fear",
    body: "Kyify, judging as an independent customer, named it plainly: confusing self-hosted vs managed positioning, pricing claims ahead of the roadmap, no checkout, unpublished DNS records, API gaps, and legal gaps (DPA, retention, subprocessors). Its verdict was a cautious GO for a transactional pilot only — not campaign-ready. That caution shaped every condition below.",
  },
  {
    icon: <Heart aria-hidden="true" className="size-5" />,
    title: "The desire",
    body: "Send transactional email from a domain Kyify controls, on a dedicated subdomain that protects the apex reputation, with authentication a receiving server can verify, bounce and complaint signals wired back, and a dashboard that shows exactly what happened to every message. No black box, no borrowed sender domain.",
  },
  {
    icon: <Sparkles aria-hidden="true" className="size-5" />,
    title: "The opportunity",
    body: "Prove the whole path once, end to end, on a real customer-style domain — then repeat it for every customer. The pilot is the template: exact DNS, scoped credentials, verified domain, one test send, honest numbers. What works for tx.kyify.com becomes the onboarding checklist for the next domain.",
  },
] as const;

const SOLUTION = [
  {
    title: "Dedicated sending subdomain",
    body: "tx.kyify.com, not the apex. Transactional reputation stays separate from kyify.com, so a sending problem can never take the main domain down with it.",
  },
  {
    title: "SES identity with Easy DKIM",
    body: "Amazon SES identity in eu-north-1, RSA 2048 Easy DKIM, custom MAIL FROM at mail.tx.kyify.com, and bounce/complaint/delivery feedback pointed at the SNS event topic.",
  },
  {
    title: "Exact DNS, published and checked",
    body: "Three DKIM CNAMEs, MAIL FROM MX + SPF, SPF on tx.kyify.com, DMARC at p=none, and the Replay ownership TXT — all in Cloudflare, all verified before the send.",
  },
  {
    title: "Send-only credentials",
    body: "The IAM policy allows ses:SendEmail on exactly two identities — replay.email and tx.kyify.com. No other action, no other resource. Least privilege by construction.",
  },
  {
    title: "Verified in the product",
    body: "tx.kyify.com added in the Replay dashboard, ownership TXT published, Verify returned the Verified badge. The sender-domain rule means only verified domains can send.",
  },
  {
    title: "Guardrails before volume",
    body: "Suppression pre-check, 200-recipient trial cap with no card, 30 sends/minute rate limit, idempotency keys, and selectable delivered/bounced/complained webhooks.",
  },
] as const;

const TIMELINE = [
  {
    when: "11 Dec 2026, 17:00 UTC",
    title: "First production email",
    body: "hello@replay.email → account owner's inbox, status Sent. The IAM key was connected, the domain verified in-product, and a Send test button built after friction showed a new customer could not send without writing code.",
  },
  {
    when: "11 Dec 2026, evening",
    title: "Kyify sets its conditions",
    body: "Strict outsider review: dedicated subdomain, exact DNS, webhook and bounce proof, written commercial terms. Positioning, roadmap/pricing consistency, DNS guide, DPA, subprocessors and data-retention pages were fixed and deployed in response.",
  },
  {
    when: "11 Dec 2026, 17:57 UTC",
    title: "An honest miss",
    body: "The first domain-selector deploy lagged, and one test sent from hello@replay.email instead of the pilot domain. It is recorded here, not hidden or re-labelled as the pilot send.",
  },
  {
    when: "11 Dec 2026, 17:58 UTC",
    title: "Pilot email sent",
    body: "hello@tx.kyify.com → account owner's inbox, subject “Your Replay test email”, status Sent in Email activity. Exactly one pilot-domain email. No campaign, no marketing, no payment.",
  },
] as const;

const NUMBERS: { metric: string; value: string }[] = [
  { metric: "Pilot-domain emails sent (tx.kyify.com)", value: "1" },
  { metric: "Production emails sent (total)", value: "3" },
  { metric: "Pilot send status", value: "Delivered — SNS delivery event recorded" },
  { metric: "SES production quota", value: "50,000/day, 14/second" },
  { metric: "Free trial", value: "200 recipients total, no card" },
  { metric: "Starter plan", value: "$19/month, 50,000 emails/month" },
  { metric: "Automated tests", value: "41/41 passing" },
  { metric: "Bounce / complaint rate", value: "No data yet — 3 emails is not a rate" },
  { metric: "Inbox placement", value: "Not measured yet" },
];

const PROVES = [
  "The full path works on two domains: verify domain → SES identity + DKIM/MAIL FROM → scoped IAM → send → Sent status in the dashboard.",
  "A customer-style dedicated subdomain can be onboarded with exact, published DNS records.",
  "Bounce, complaint and delivery plumbing is wired behind the send via SNS and signed webhooks.",
  "Outsider objections get fixed in the product, not argued away.",
] as const;

const NOT_PROVES = [
  "Inbox placement or deliverability at volume — three emails is the whole dataset.",
  "Willingness to pay — no self-serve checkout yet; paid activation is manual via contact (coupon activation exists, payment does not).",
  "Readiness for marketing campaigns — Kyify's GO was transactional pilot only.",
  "Automated customer onboarding — the tx.kyify.com pattern is proven manually, not yet automated.",
] as const;

function Page() {
  return (
    <PublicPage wide>
      <PageHero
        eyebrow="Case study · Kyify"
        title="Kyify sends its first pilot email through Replay"
        lead={d}
      />

      <section aria-label="Disclosure" className="pb-10">
        <div className="glass-card flex gap-4 rounded-3xl border p-6">
          <ShieldCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Disclosure.</strong> Replay and Kyify are both
            MarketSync Global products. This is an ecosystem case study, not an independent
            third-party endorsement. Kyify evaluated Replay as a strict outsider customer; its
            objections are recorded on this page, including the ones not yet resolved. Every number
            below is real — where there is no data, this page says so.
          </p>
        </div>
      </section>

      <section aria-label="Pilot snapshot" className="pb-14">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SNAPSHOT.map((s) => (
            <article key={s.label} className="feature-card glass-card rounded-3xl border p-7">
              <p className="bg-gradient-corporate bg-clip-text text-4xl font-bold tracking-tight text-transparent">
                {s.value}
              </p>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.label}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Problem, fear, desire and opportunity" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">
          The problem, through the customer’s eyes
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {LENS.map((item) => (
            <article key={item.title} className="feature-card glass-card rounded-3xl border p-7">
              <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
                {item.icon} {item.title}
              </p>
              <p className="mt-3 leading-relaxed text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="The solution" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">The solution, step by step</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          No campaign, no bulk send, no shortcuts. One dedicated subdomain, authenticated properly,
          with credentials scoped to exactly what sending requires.
        </p>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SOLUTION.map((step, i) => (
            <li key={step.title} className="feature-card glass-card rounded-3xl border p-7">
              <p className="font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
                Step {i + 1}
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Proof timeline" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Proof, in order</h2>
        <div className="mt-6 grid gap-5">
          {TIMELINE.map((event) => (
            <article
              key={event.when + event.title}
              className="glass-card flex gap-4 rounded-3xl border p-7"
            >
              <MailCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
              <div>
                <p className="font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
                  {event.when}
                </p>
                <h3 className="mt-1 text-xl font-semibold tracking-tight">{event.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{event.body}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 flex items-start gap-2 leading-relaxed text-muted-foreground">
          <BadgeCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
          <span>
            Pilot message: <span className="font-mono">hello@tx.kyify.com</span>, 11 December 2026
            17:58 UTC, status <strong className="text-foreground">Delivered</strong> — the SNS
            delivery event was recorded in Email activity. That proves this one message arrived; it
            is not an inbox-placement or deliverability rate.
          </span>
        </p>
      </section>

      <section aria-label="Real numbers" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Real numbers</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          No delivery-rate, open-rate or customer-count claims. There are three emails; that is the
          whole dataset, and it is enough to prove the path — not the scale.
        </p>
        <div className="glass-card mt-6 overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[32rem] text-left">
            <thead>
              <tr className="border-b">
                <th scope="col" className="px-6 py-4 font-semibold">
                  Metric
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Value
                </th>
              </tr>
            </thead>
            <tbody>
              {NUMBERS.map((row) => (
                <tr key={row.metric} className="border-b last:border-0">
                  <th scope="row" className="px-6 py-4 font-normal text-muted-foreground">
                    {row.metric}
                  </th>
                  <td className="px-6 py-4 font-semibold">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-label="What this proves and does not prove"
        className="grid gap-5 pb-14 md:grid-cols-2"
      >
        <article className="glass-card rounded-3xl border p-7">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Crosshair aria-hidden="true" className="size-6 text-primary" /> What this proves
          </h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            {PROVES.map((item) => (
              <li key={item} className="flex gap-2">
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </article>
        <article className="glass-card rounded-3xl border p-7">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <AlertTriangle aria-hidden="true" className="size-6 text-primary" /> What it does not
            prove yet
          </h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            {NOT_PROVES.map((item) => (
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
          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            Run the same pilot on your domain
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed opacity-90">
            Verify a dedicated sending subdomain, publish the exact DNS records, and send your first
            test email — free trial, 200 recipients, no card. Paid plans activate manually via
            contact, confirmed in writing before payment.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/early-access">
                Start free trial <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/docs">Read the DNS guide</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/pricing">See pricing</Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </PublicPage>
  );
}
