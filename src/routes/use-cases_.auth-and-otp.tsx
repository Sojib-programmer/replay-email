import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  KeyRound,
  ScrollText,
  ShieldCheck,
  Webhook,
  X,
} from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { WordmarkInline } from "@/components/logo";
import { CtaBand, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Send OTP, password-reset, magic-link and security email from your exact verified domain through Replay's HTTP API, with an email log and signed webhooks. Controlled early access; no delivery-time or inbox-placement guarantee.";

const FAQS = [
  {
    q: "Does Replay generate or verify the OTP?",
    a: "No. Your application or auth provider generates the code or token, sets its expiry, limits attempts and invalidates it after use. Replay sends the rendered email and records its delivery state.",
  },
  {
    q: "Can I use Replay with Supabase Auth or Auth.js?",
    a: "Yes, as a backend integration pattern: a Supabase Send Email Auth Hook handler or an Auth.js email callback renders the message server-side and calls Replay's HTTP API. Replay does not claim a native Supabase or Auth.js connector or package.",
  },
  {
    q: "Does Replay guarantee how fast an OTP arrives or that it reaches the inbox?",
    a: "No. Replay does not publish a delivery-time percentile or SLA and does not guarantee inbox placement. Authentication records support alignment, but receiving providers still decide placement.",
  },
  {
    q: "What does Delivered mean in Replay?",
    a: "Delivered means the receiving mail server accepted the message. It does not prove inbox placement or that the recipient opened it. Bounced, complained and failed states are recorded separately.",
  },
  {
    q: "Which From address can auth email use?",
    a: "The From domain must exactly match a verified sending domain. If tx.example.com is verified, use an address such as auth@tx.example.com. Using auth@example.com requires example.com itself to be verified.",
  },
] as const;

export const Route = createFileRoute("/use-cases_/auth-and-otp")({
  head: () => ({
    ...seo(
      "/use-cases/auth-and-otp",
      "Authentication email and OTP delivery with a record — Replay",
      d,
    ),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
          { name: "Authentication email and OTP", path: "/use-cases/auth-and-otp" },
        ]),
      ),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      }),
    ],
  }),
  component: Page,
});

const FLOW = [
  {
    title: "Your backend creates the secret",
    body: "Generate the OTP, reset token or magic link in your application or auth provider. Set a short expiry, single-use invalidation and attempt limits there.",
  },
  {
    title: "Render the final message",
    body: "Your server renders the subject, plain text and HTML. Starter OTP and reset templates can be copied or loaded into Compose; saved template IDs with variables are roadmap.",
  },
  {
    title: "Call Replay from the server",
    body: "POST the rendered message to Replay with a server-side API key and a unique Idempotency-Key for that auth event. The From domain must exactly match a verified domain.",
  },
  {
    title: "Check the record, not a guess",
    body: "Store the returned Replay email ID against the auth event without logging the secret. Follow later state in Email activity, by retrieval, or through signed webhooks.",
  },
] as const;

const PATTERNS = [
  {
    name: "Custom backend",
    body: "Call Replay directly from your Node, Go, Python or other server code after your auth logic creates the code or link.",
    status: "HTTP API pattern",
  },
  {
    name: "Supabase Auth",
    body: "Use a server-side Send Email Auth Hook handler to receive the auth event, render the message and call Replay. Check the hook payload and secret handling against your Supabase project configuration.",
    status: "Backend hook pattern",
  },
  {
    name: "Auth.js / NextAuth",
    body: "Use a custom email provider or sendVerificationRequest callback to render the verification message server-side and call Replay with the key kept in server secrets.",
    status: "Backend callback pattern",
  },
] as const;

const SAFETY = [
  "Expire codes and links quickly, invalidate after use, and cap verification attempts in the auth backend.",
  "Throttle by account, recipient, IP or device and enforce a resend cooldown. Replay's account rate limit is not a complete OTP-abuse defence by itself.",
  "Use one recipient for an auth message, include plain text as well as HTML, and state the expiry and what to do if the request was not expected.",
  "Use a unique Idempotency-Key per auth event. Reuse it only when retrying that same event; a newly generated code needs a new key.",
  "Never put a real API key, OTP, reset token or magic link in client code, analytics, support tickets or application logs.",
  "For an email-address change, confirm the new address and notify the old address where your security policy requires it.",
] as const;

const PROOF = [
  {
    item: "HTTP send API, verified-domain rule, idempotency, rate limit and suppression checks",
    state: "Live and tested",
  },
  {
    item: "Email log, retrieval by ID and signed delivered/bounced/complained webhooks",
    state: "Live and tested",
  },
  {
    item: "Transactional sending path from a verified subdomain",
    state: "Recorded Delivered in the Kyify ecosystem pilot",
  },
  {
    item: "OTP and reset starter templates",
    state: "Available to copy or load into Compose; saved template IDs are roadmap",
  },
  {
    item: "External auth-email volume, delivery-time percentiles and inbox placement",
    state: "Not measured yet — no speed or placement claim",
  },
  {
    item: "SMTP submission for auth providers",
    state: "Roadmap — use the HTTP API pattern today",
  },
] as const;

const LIMITS = [
  "Replay is in controlled early access for managed transactional email. This page does not claim external customer results for auth email.",
  "Managed sending runs through Amazon SES. No dedicated IP, dedicated pool or reputation isolation is offered on this page or implied by a verified subdomain.",
  "DKIM, SPF, custom MAIL FROM and DMARC support authentication and alignment. They do not guarantee inbox placement or prevent every spam-folder outcome.",
  "No delivery-time target, percentile or SLA is published. Measure the full path in your own integration before making a timing claim to your users.",
  "The account limit is tiered by plan (trial 30, Launch 120, Starter 300, Growth 600 sends per minute). Your auth system still needs per-user, per-recipient and network-level throttling and resend controls.",
  "The free trial allows 200 recipients in total and a verified domain is required before a real send. The dashboard dry-run tester validates a payload without sending it.",
] as const;

const CURL = `curl -X POST https://replay.email/api/public/emails \\
  -H "Authorization: Bearer rp_your_api_key" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: auth-event-unique-id" \\
  -d '{
    "from": "Your App <auth@tx.example.com>",
    "to": ["user@example.com"],
    "subject": "Your verification code",
    "text": "Your verification code is 123456. It expires in 10 minutes. If you did not request it, ignore this email.",
    "html": "<p>Your verification code is <strong>123456</strong>.</p><p>It expires in 10 minutes. If you did not request it, ignore this email.</p>"
  }'`;

function Page() {
  return (
    <PublicPage wide>
      <section className="py-14 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
          Pillar use case · Authentication email · Controlled early access
        </p>
        <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-[2.5rem] sm:leading-[1.1]">
          Login codes with a delivery record you can check
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Your backend creates the OTP, password-reset link or magic link. Replay sends the rendered
          message from your exact verified domain through its HTTP API and records what happened
          next — so “the code never arrived” becomes a status your team can inspect, not a guess.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/early-access">
              Start free trial <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/docs">Read the API docs</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/tools/email-templates">OTP and reset templates</Link>
          </Button>
        </div>
      </section>

      <section aria-label="Honest status" className="pb-10">
        <div className="glass-card flex gap-4 rounded-3xl border p-6">
          <ShieldCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Honest status.</strong> The API, verified-domain
            sending, email log and signed webhooks behind this use case are live. Auth-specific
            external volume, delivery-time percentiles and inbox placement are not measured yet.
            Replay therefore makes no delivery-time or inbox-placement guarantee on this page.
          </p>
        </div>
      </section>

      <section aria-label="Responsibility split" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Who owns what</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
          Authentication is a security system, not just an email send. Keeping the boundary clear
          prevents a delivery tool from being mistaken for an identity provider.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <article className="feature-card glass-card rounded-3xl border p-7">
            <KeyRound aria-hidden="true" className="size-7 text-primary" />
            <h3 className="mt-4 text-xl font-semibold tracking-tight">Your app or auth provider</h3>
            <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
              <li>Creates and hashes or otherwise protects OTPs and tokens</li>
              <li>Sets expiry, single-use rules, attempt limits and account-recovery policy</li>
              <li>Throttles requests and resends by account, recipient and network signals</li>
              <li>Renders the final subject, text and HTML on the server</li>
            </ul>
          </article>
          <article className="feature-card glass-card rounded-3xl border p-7">
            <ScrollText aria-hidden="true" className="size-7 text-primary" />
            <h3 className="mt-4 text-xl font-semibold tracking-tight"><WordmarkInline /></h3>
            <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
              <li>Accepts the rendered message only for an exact verified From domain</li>
              <li>Applies account rate, quota, idempotency and suppression checks</li>
              <li>Sends through managed Amazon SES with the domain authentication you publish</li>
              <li>Records queued, sent, delivered, bounced, complained or failed state</li>
            </ul>
          </article>
        </div>
      </section>

      <section aria-label="How it works" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">How an auth email flows</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2">
          {FLOW.map((step, index) => (
            <li key={step.title} className="feature-card glass-card rounded-3xl border p-7">
              <p className="font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
                Step {index + 1}
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="API example" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">One server-side API call</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
          Replace the example code, domain, recipient and key. If{" "}
          <code className="font-mono text-foreground">tx.example.com</code> is the verified domain,
          the From address must use that exact domain. A successful API response returns an email ID
          and an initial status; it is not by itself proof of delivery.
        </p>
        <CodeBlock code={CURL} title="POST /api/public/emails" className="mt-6" />
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Before a real send, the dashboard dry-run tester can validate the payload shape and
          verified-domain warning without sending anything or using trial quota.
        </p>
      </section>

      <section aria-label="Integration patterns" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Integration patterns</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {PATTERNS.map((pattern) => (
            <article key={pattern.name} className="feature-card glass-card rounded-3xl border p-7">
              <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                {pattern.status}
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{pattern.name}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{pattern.body}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          These are backend patterns, not native connectors. Keep the Replay API key in server
          secrets and verify the current hook or callback contract in your auth provider before
          building.
        </p>
      </section>

      <section aria-label="Support record" className="pb-14">
        <div className="glass-card rounded-3xl border p-7 sm:p-8">
          <Webhook aria-hidden="true" className="size-7 text-primary" />
          <h2 className="mt-4 text-3xl font-semibold tracking-tight">
            Support can check the state
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
            When a user says a reset code never arrived, support can look up the Replay email ID and
            see whether the message is queued, sent, delivered, bounced, complained or failed.
            Signed webhooks can feed the same state back into your product. Suppressed recipients
            are blocked before sending.
          </p>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Delivered</strong> means the receiving mail server
            accepted the message. It does not prove inbox placement or that the recipient opened it,
            so support should describe the record exactly rather than promise where the message
            landed.
          </p>
        </div>
      </section>

      <section aria-label="Safety checklist" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Auth-email safety checklist</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {SAFETY.map((item) => (
            <li key={item} className="glass-card flex gap-3 rounded-3xl border p-6">
              <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
              <span className="leading-relaxed text-muted-foreground">{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Proof status" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Proof status, honestly</h2>
        <div className="glass-card mt-6 overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[36rem] text-left">
            <thead>
              <tr className="border-b">
                <th scope="col" className="px-6 py-4 font-semibold">
                  Capability or claim
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  State today
                </th>
              </tr>
            </thead>
            <tbody>
              {PROOF.map((row) => (
                <tr key={row.item} className="border-b last:border-0">
                  <th scope="row" className="px-6 py-4 font-normal text-muted-foreground">
                    {row.item}
                  </th>
                  <td className="px-6 py-4 font-semibold">{row.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          The Kyify pilot is an ecosystem proof of the transactional path, not an external
          auth-email customer result. Read the{" "}
          <Link
            to="/case-studies/kyify"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Kyify case study
          </Link>{" "}
          for its exact scope.
        </p>
      </section>

      <section aria-label="Limits" className="pb-14">
        <article className="glass-card rounded-3xl border p-7 sm:p-8">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <AlertTriangle aria-hidden="true" className="size-6 text-primary" /> Limits today
          </h2>
          <ul className="mt-5 grid gap-3 leading-relaxed text-muted-foreground">
            {LIMITS.map((item) => (
              <li key={item} className="flex gap-2">
                <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            Check your current SPF, DKIM and DMARC records with the{" "}
            <Link
              to="/tools/email-auth-checker"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              free email authentication checker
            </Link>
            , then use the guided domain connection flow in the dashboard for the exact records
            Replay needs. If a code still does not arrive, work through{" "}
            <Link
              to="/blog/$slug"
              params={{ slug: "otp-email-not-received" }}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              OTP email not received: 7 causes and fixes
            </Link>
            .
          </p>
        </article>
      </section>

      <section aria-label="FAQ" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">FAQ</h2>
        <div className="mt-6 grid gap-5">
          {FAQS.map((faq) => (
            <article key={faq.q} className="glass-card rounded-3xl border p-6">
              <h3 className="text-lg font-semibold tracking-tight">{faq.q}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{faq.a}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Next step" className="pb-4">
        <div className="glass-cta bg-gradient-corporate rounded-3xl p-8 text-primary-foreground sm:p-10">
          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            Prove auth email on your own domain first
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed opacity-90">
            Free trial, 200 recipients, no card. Verify your sending domain, validate the payload
            with the dry-run tester, then send a controlled test and inspect the record before real
            users depend on it.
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
              <Link to="/pricing">See pricing</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/use-cases">More use cases</Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </PublicPage>
  );
}
