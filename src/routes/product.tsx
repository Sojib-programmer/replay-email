import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { DashboardPanel, type DashboardVariant } from "@/components/dashboard-showcase";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Reveal } from "@/components/reveal";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "See the Replay dashboard before you sign up: overview, email activity with delivery proof, verified domains, mailbox, signed webhooks and API keys. Free trial, no card.";
const FAQS = [
  { q: "What does the Replay dashboard show?", a: "Overview counts, every accepted email with its delivery state, verified domains, mailbox, webhook deliveries and API keys — the same screens shown on this page, with your own data." },
  { q: "What does Delivered mean in Replay?", a: "Delivered means the receiving server accepted the message. It is not a promise the message reached the inbox folder or was opened — Replay shows the exact state it can prove." },
  { q: "Do I need code to send email with Replay?", a: "No. Compose and Mailbox send from the dashboard. Developers can use the HTTP API, TypeScript or Python SDK, CLI, SMTP in the self-host pack, or MCP for AI agents — same verified-domain rule everywhere." },
  { q: "Is there a free trial?", a: "Yes — 200 recipients total, no card. Paid plans start at $9/month with a hard cap, so there are no surprise overage bills. Every send carries a Powered by Replay footer on every plan." },
];
export const Route = createFileRoute("/product")({
  head: () => ({
    ...seo("/product", "Product — email dashboard with delivery proof — Replay", d),
    scripts: [
      jsonLd(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Product", path: "/product" }])),
      jsonLd({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }),
    ],
  }),
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" }),
  component: Page,
});

const TOUR: { variant: DashboardVariant; eyebrow: string; title: string; body: string; points: string[]; link: { to: string; label: string } }[] = [
  { variant: "overview", eyebrow: "Overview", title: "Know your email health in one glance", body: "Accepted, delivered and needs-attention — plus a getting-started checklist that tracks your real progress: verify a domain, create a key, send your first email.", points: ["Real counts from your sends, never sample data", "Next step always visible", "Recent activity without digging"], link: { to: "/auth", label: "Start free — see your overview" } },
  { variant: "activity", eyebrow: "Email activity", title: "Proof on every send, not hope", body: "Every accepted message is stored with payload, recipients and state. Open one to see its timeline — delivered, queued, bounced or complained — and fix the cause instead of guessing.", points: ["Delivered = receiving server accepted it, stated exactly", "Searchable log for support and billing questions", "Failure reasons you can act on"], link: { to: "/use-cases/auth-and-otp", label: "See it for sign-in codes" } },
  { variant: "domains", eyebrow: "Domains", title: "Your domain, verified step by step", body: "A guided wizard for 16 DNS hosts — Cloudflare, GoDaddy, Namecheap, Hostinger and more. Publish the records, we check them, sending unlocks only when ownership, DKIM and MAIL FROM pass. Your root mail stays untouched.", points: ["Copy-ready records per DNS host", "Auto-recheck while you publish", "Send a test the moment you unlock"], link: { to: "/tools/email-auth-checker", label: "Check your domain free" } },
  { variant: "mailbox", eyebrow: "Mailbox", title: "Webmail for people, same infrastructure", body: "Compose, drafts, search and threads for your brand addresses — plain words, no code. Sending and receiving are live today; receiving is enabled per domain by us, proven on our own addresses.", points: ["hello@, support@, enquiry@ from verified domains", "Drafts saved to your account", "Same delivery log behind every send"], link: { to: "/inbox", label: "Explore the mailbox" } },
  { variant: "webhooks", eyebrow: "Webhooks", title: "Your app hears every state change", body: "Signed events for delivered, bounced and complained, with a delivery log, retries and a circuit breaker. Bounces and complaints suppress the address automatically, so bad mail is not sent again.", points: ["HMAC-SHA256 signatures with timestamps", "Retry log you can inspect", "Suppressions enforced before sending"], link: { to: "/docs", label: "Read the webhook docs" } },
  { variant: "keys", eyebrow: "API keys & agents", title: "Connect your app — or your AI agent", body: "One key for the HTTP API, TypeScript and Python SDKs, CLI and SMTP. AI agents connect through OAuth MCP with scopes you approve, and disconnect revokes access. No key sharing, no extra powers.", points: ["Keys shown once, stored hashed", "OAuth scopes: send, read, domains, suppressions", "Revoke anytime"], link: { to: "/developers", label: "Developer routes" } },
];

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Product" title="See the dashboard. Then send with proof." lead={d} />
      <div className="flex flex-wrap gap-3 pb-4">
        <Button asChild size="lg"><Link to="/auth">Start free — 200 emails, no card <ArrowRight className="size-4" /></Link></Button>
        <Button asChild size="lg" variant="outline"><Link to="/pricing">Pricing from $9</Link></Button>
      </div>
      {TOUR.map((t, i) => (
        <Reveal as="section" key={t.variant} aria-label={t.eyebrow} className="grid items-center gap-8 border-t border-border/60 py-12 sm:py-16 lg:grid-cols-2">
          <div className={i % 2 ? "lg:order-2" : ""}>
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">{t.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance">{t.title}</h2>
            <p className="mt-3 leading-[1.7] text-muted-foreground">{t.body}</p>
            <ul className="mt-5 grid gap-2.5">
              {t.points.map((p) => (
                <li key={p} className="flex gap-2.5 text-[15px]"><Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />{p}</li>
              ))}
            </ul>
            <p className="mt-6"><Link to={t.link.to} className="font-semibold text-primary underline-offset-4 hover:underline">{t.link.label} →</Link></p>
          </div>
          <DashboardPanel variant={t.variant} className={i % 2 ? "lg:order-1" : ""} />
        </Reveal>
      ))}
      <section aria-label="FAQ" className="border-t border-border/60 py-12">
        <h2 className="text-3xl font-semibold tracking-[-0.03em]">Questions, answered</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {FAQS.map((f) => (
            <div key={f.q}><h3 className="font-semibold">{f.q}</h3><p className="mt-1.5 leading-relaxed text-muted-foreground">{f.a}</p></div>
          ))}
        </div>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
