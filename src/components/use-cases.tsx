import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  Check,
  Forward,
  KeyRound,
  MessagesSquare,
  ReceiptText,
  Rocket,
  ShoppingBag,
  Siren,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { UseCaseScene } from "@/components/use-case-scene";
import { EmailTypeIcon, USE_CASE_ICON } from "@/components/email-type-icons";

type UseCase = {
  id: string;
  icon: LucideIcon;
  title: string;
  headline: string;
  forWhom: string;
  replayDoes: string;
  /** The real pain moment, in the customer's words. */
  pain: string;
  painPoints: string[];
  /** How Replay solves it, step by step. */
  solution: string[];
  flow: string[];
  example: string;
  /**
   * Honest proof state. "Path proven" = the sending path behind this case
   * has a recorded production delivery. "Mechanism proven" = the API/log/
   * webhook pieces exist and are tested, but this exact job has no volume
   * data yet. "Paid pilot" = planned/managed, not self-serve live.
   */
  proofStatus: "Path proven" | "Mechanism proven" | "Paid pilot";
  proof: string;
  notYet: string;
  snippetTitle: string;
  snippet: string;
};

const USE_CASES: UseCase[] = [
  {
    id: "authentication",
    icon: KeyRound,
    title: "Authentication email (OTP)",
    headline: "Sign-in codes your users can actually find",
    forWhom: "For apps with OTP, reset and magic-link login",
    replayDoes:
      "Replay sends from your verified domain and logs every code, so support can check what went out.",
    pain: "“The code never arrived.” The user is locked out, support cannot see whether anything was sent, and a code that lands in spam or minutes late is a lost signup.",
    painPoints: [
      "OTP, reset and magic-link email is time-critical — late means useless",
      "Shared provider pools put your login email behind other senders' reputation",
      "No message log means support guesses instead of checking",
    ],
    solution: [
      "Send from your own verified domain (dedicated subdomain, DKIM/SPF/DMARC) so login email carries your reputation, not a pool's",
      "Every send is stored with status — queued, sent, delivered, bounced — visible in Email activity",
      "Suppressed addresses are blocked before sending, so dead addresses stop hurting you",
      "Idempotency keys stop a retried request from sending the same code twice",
    ],
    flow: [
      "User requests sign-in",
      "Your app calls Replay",
      "Code sent from your domain",
      "Webhook confirms state",
    ],
    example:
      "A one-time code or reset link sent the moment it is requested, with the message stored in your log if a user says it never arrived.",
    proofStatus: "Path proven",
    proof:
      "The transactional path behind this case is production-proven: the Kyify pilot email from hello@tx.kyify.com was recorded Delivered via SNS on 11 Dec 2026. See the Kyify case study.",
    notYet:
      "OTP volume, latency percentiles and inbox placement are not measured yet — three production emails is the whole dataset. No delivery-time guarantee is promised.",
    snippetTitle: "POST /api/public/emails",
    snippet: `{
  "from": "Your App <auth@yourapp.com>",
  "to": "user@example.com",
  "subject": "Your sign-in code",
  "html": "<p>Your code is <strong>482913</strong>. It expires in 10 minutes.</p>"
}`,
  },
  {
    id: "saas-onboarding",
    icon: Rocket,
    title: "SaaS activation",
    headline: "Welcome email that starts activation",
    forWhom: "For SaaS teams onboarding new workspaces",
    replayDoes:
      "Replay sends welcome and verify email from your domain, with webhooks when state changes.",
    pain: "A new workspace that never confirms its email never activates. The welcome email is the first product experience — and the one most teams cannot inspect when it fails.",
    painPoints: [
      "Verify-email and welcome messages decide whether signup becomes activation",
      "A bounced welcome usually means a typo'd address nobody tells you about",
      "Activation email from an unknown domain looks like phishing to users and filters",
    ],
    solution: [
      "Welcome and verify email from your verified domain, authenticated with DKIM/SPF/DMARC",
      "Delivered/bounced/complained webhooks your product can act on — resend, prompt in-app, or clean the address",
      "One API (or MCP for your AI agent) for welcome, verify and getting-started sequences",
      "Free trial of 200 recipients, no card, to prove activation email on your own domain first",
    ],
    flow: [
      "Account created",
      "Welcome email queued",
      "Sent from your domain",
      "Log + webhook tracked",
    ],
    example:
      "Welcome, verify-email and getting-started messages from your own verified domain, visible in the message log when sending fails.",
    proofStatus: "Mechanism proven",
    proof:
      "Sending, logging, signed webhooks and the trial cap are live and covered by the automated test suite; the Kyify pilot proves the same path end to end.",
    notYet:
      "No activation-lift or open-rate numbers are claimed — Replay has no customer cohort data yet, and templates are not live, so sequences are sent from your code.",
    snippetTitle: "POST /api/public/emails",
    snippet: `{
  "from": "Your App <hello@yourapp.com>",
  "to": "new.user@example.com",
  "subject": "Welcome aboard",
  "html": "<p>Confirm your email to activate your workspace.</p>"
}`,
  },
  {
    id: "ecommerce",
    icon: ShoppingBag,
    title: "E-commerce orders",
    headline: "Order email customers do not chase you for",
    forWhom: "For stores sending confirmations, shipping and receipts",
    replayDoes:
      "Replay records each order email with payload and status, ready for support to inspect.",
    pain: "“Where is my order?” starts as a missing confirmation email. Every order, dispatch and receipt email a customer cannot find becomes a support ticket and a trust problem.",
    painPoints: [
      "Confirmation, shipping and receipt email carries the whole post-purchase experience",
      "Support needs the exact message and status, not a provider's summary",
      "Cash-on-delivery and marketplace orders live or die on clear email updates",
    ],
    solution: [
      "Order, dispatch and receipt email from your store's verified domain",
      "Full payload and status per message in the log, so support answers with facts",
      "Bounce/complaint suppression keeps bad customer addresses from being mailed again",
      "Signed webhooks feed delivery state back into your store system",
    ],
    flow: ["Order placed", "Confirmation sent", "Shipment update sent", "Receipt in message log"],
    example:
      "Every order, dispatch and receipt email recorded with payload and status, so support can see exactly what was sent and when.",
    proofStatus: "Mechanism proven",
    proof:
      "The send/log/webhook/suppression mechanism is live and tested; the Kyify pilot proves authenticated sending from a customer-style subdomain.",
    notYet:
      "No store is sending order volume through Replay yet, and attachments are not supported — link to the receipt or invoice instead of attaching a PDF.",
    snippetTitle: "POST /api/public/emails",
    snippet: `{
  "from": "Your Store <orders@yourstore.com>",
  "to": "customer@example.com",
  "subject": "Order #1042 confirmed",
  "html": "<p>Thanks for your order. View your receipt: https://yourstore.com/orders/1042</p>"
}`,
  },
  {
    id: "invoices-payments",
    icon: ReceiptText,
    title: "Invoices & payment alerts",
    headline: "Invoice and payment alerts, tied to billing",
    forWhom: "For subscription and invoicing products",
    replayDoes:
      "Replay sends the alert and returns signed webhooks your billing system can act on.",
    pain: "A missed invoice or failed-payment alert becomes late revenue. Billing email that silently fails is money leaking where nobody is looking.",
    painPoints: [
      "Invoice, renewal and payment-failed email directly protects revenue",
      "Billing systems need machine-readable delivery state, not a dashboard glance",
      "A hard-bounced billing contact must stop receiving — and be flagged to fix",
    ],
    solution: [
      "Invoice and payment alerts from your verified billing subdomain",
      "HMAC-signed webhooks for sent/delivered/bounced/complained, selectable per endpoint",
      "Permanent bounces and complaints write suppressions automatically",
      "Idempotency keys keep a billing retry from double-emailing a customer",
    ],
    flow: [
      "Invoice issued",
      "Replay sends alert",
      "Signed webhook returns",
      "Billing system updates",
    ],
    example:
      "Invoice, payment-failed and renewal emails tied back to your billing system through signed webhooks on every state change.",
    proofStatus: "Mechanism proven",
    proof:
      "Signed webhooks, suppression writes from SNS bounce/complaint events and idempotency are implemented and tested.",
    notYet:
      "Webhook retry with backoff and a delivery log are live; poll message status too for critical invoices. PDF attachments are not supported yet.",
    snippetTitle: "Webhook event",
    snippet: `{
  "type": "email.delivered",
  "data": { "to": "billing@example.com", "subject": "Invoice INV-2041" }
}`,
  },
  {
    id: "product-notifications",
    icon: BellRing,
    title: "Product notifications",
    headline: "Mentions and approvals, without the black box",
    forWhom: "For collaboration and workflow products",
    replayDoes:
      "Replay turns product events into email through one API call, with queue and log visibility.",
    pain: "Mentions, approvals and activity digests lose their value when they are delayed, duplicated, or silently dropped — and users blame your product, not the mail layer.",
    painPoints: [
      "Notification email competes with in-app alerts; duplicates destroy trust",
      "Silent drops look like product bugs",
      "Digest and approval email needs per-message state for debugging",
    ],
    solution: [
      "One API call per product event, from your verified domain",
      "Idempotency keys dedupe retried events for 24 hours",
      "Tiered rate limit (30–600 sends/minute by plan) protects your domain from a runaway loop",
      "Message log shows exactly what was sent, to whom, and its state",
    ],
    flow: [
      "Event happens in app",
      "Notification queued",
      "Sent from your stack",
      "Status in dashboard",
    ],
    example:
      "Product events turned into email through one API call, with queue and log visibility instead of a black box.",
    proofStatus: "Mechanism proven",
    proof:
      "API send, idempotency, rate limiting and the message log are live; the test suite covers the dedupe and limit rules.",
    notYet:
      "There is no built-in digest builder, template engine or preference centre yet — your product decides who gets what; Replay sends and records it.",
    snippetTitle: "POST /api/public/emails",
    snippet: `{
  "from": "Your App <notify@yourapp.com>",
  "to": "teammate@example.com",
  "subject": "You were mentioned",
  "html": "<p>Open your workspace to see the comment.</p>"
}`,
  },
  {
    id: "alerts-monitoring",
    icon: Siren,
    title: "Alerts & monitoring",
    headline: "Incident alerts with a record for review",
    forWhom: "For teams running monitors and on-call",
    replayDoes:
      "Replay sends alerts from your stack and keeps the stored record for post-incident review.",
    pain: "Downtime alerts must leave fast — and after the incident, someone asks “were we even notified?” Without a stored record, that question has no answer.",
    painPoints: [
      "Alert email is often the fallback when chat/pager tooling is down",
      "Post-incident review needs proof of what was sent and when",
      "Alert storms can burn a sending domain's reputation in minutes",
    ],
    solution: [
      "Alerts from your own verified alerts subdomain, separate from product email",
      "Every alert stored with status for post-incident review",
      "Account rate limit caps an alert storm before it damages your domain",
      "Delivered/bounced webhooks confirm the on-call inbox actually received it",
    ],
    flow: [
      "Monitor detects issue",
      "Alert sent via API",
      "On-call inbox notified",
      "Log kept for review",
    ],
    example:
      "Incident and threshold alerts sent from infrastructure you control, with a stored record for post-incident review.",
    proofStatus: "Mechanism proven",
    proof:
      "Authenticated sending with a recorded Delivered event is proven (Kyify pilot); the log, webhooks and rate limit behind alerting are live.",
    notYet:
      "Replay offers no latency SLA and should be one alert channel, not your only pager. Queue/retry for provider outages is on the roadmap.",
    snippetTitle: "POST /api/public/emails",
    snippet: `{
  "from": "Monitoring <alerts@yourapp.com>",
  "to": "oncall@example.com",
  "subject": "[Alert] API latency above threshold",
  "html": "<p>p95 latency crossed your alert threshold.</p>"
}`,
  },
  {
    id: "marketplace-messages",
    icon: MessagesSquare,
    title: "Marketplace messages",
    headline: "Buyer–seller messages that do not get lost",
    forWhom: "For marketplaces and platforms",
    replayDoes: "Replay notifies the other side from your domain and keeps every send in the log.",
    pain: "A lost offer, message or dispute notice can lose the transaction — and the trust of both sides. Marketplace email is the conversation when users are offline.",
    painPoints: [
      "Buyer–seller notifications carry money and trust at the same time",
      "One side's bad address must not poison sending for everyone else",
      "Disputes need a record of exactly what each side was told",
    ],
    solution: [
      "Message, offer and dispute notifications from your verified domain",
      "Per-message log with payload and status for dispute evidence",
      "Suppression pre-check stops mailing addresses that hard-bounced or complained",
      "Signed webhooks let your platform react to delivery state in real time",
    ],
    flow: [
      "Message posted",
      "Counterparty notified",
      "Delivery state tracked",
      "Failed sends stay in log",
    ],
    example:
      "Marketplace notifications sent from your verified domain, with failed messages kept in the log instead of lost.",
    proofStatus: "Mechanism proven",
    proof:
      "Send, log, suppression and signed-webhook mechanisms are live and tested on the same path as the Kyify pilot.",
    notYet:
      "One-click replay/resend of a failed message is not live yet, and there is no inbound reply routing — replies go to your reply_to address, not back into the thread automatically.",
    snippetTitle: "Webhook event",
    snippet: `{
  "type": "email.bounced",
  "data": { "to": "seller@example.com", "subject": "New offer on your listing" }
}`,
  },
  {
    id: "forwarding",
    icon: Forward,
    title: "Inbound forwarding to Gmail",
    headline: "hello@ and team@ on your domain, read in Gmail",
    forWhom: "For paid customers who live in Gmail",
    replayDoes:
      "Paid plans include forwarding aliases on your domain delivered to a verified Gmail inbox — no extra Workspace seats.",
    pain: "Customers write to hello@ and team@ on your domain. Without forwarding, those messages go nowhere — or you pay for a full mailbox seat for every alias.",
    painPoints: [
      "Professional addresses on your domain, without buying a seat per alias",
      "Inbound mail and outbound sending reputation must not collide",
      "Forwarding to an unverified inbox is an abuse and privacy risk",
    ],
    solution: [
      "Launch includes 2 aliases, Starter 5, Growth 25 (+10 for $5/month), on your verified domain",
      "Every destination Gmail click-verifies before a single message forwards",
      "Forwarding runs on inbound routing; sending stays on your separate verified subdomain, so reputation never mixes",
      "Aliases, not mailboxes: no inbox or storage held in Replay, metadata-only logs",
    ],
    flow: [
      "Paid plan activated",
      "Alias created on your domain",
      "Gmail destination verified",
      "Mail forwards to Gmail",
    ],
    example:
      "team@yourapp.com forwards to the Gmail inbox your team already reads, set up through managed setup after your plan is activated in writing.",
    proofStatus: "Paid pilot",
    proof:
      "The plan, pricing and abuse rules are published on the pricing page, and the sending side it pairs with is production-proven. Forwarding itself starts as a managed pilot, not a self-serve toggle.",
    notYet:
      "Not on the free trial, no catch-all and no reply-from address in phase 1, and reserved names such as support@ and billing@ are not available as forwarding aliases. Self-serve alias management is phase 2, after the concierge pilot proves demand.",
    snippetTitle: "Managed setup",
    snippet: `hello@yourapp.com    -> you@gmail.com (verified)
team@yourapp.com     -> you@gmail.com (verified)
sales@yourapp.com    -> you@gmail.com (verified)
# Launch: 2 aliases · Starter: 5 · Growth: 25 · +10 for $5/month`,
  },
];

function FlowSteps({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2" aria-label="Replay flow">
      {steps.map((step, i) => (
        <li key={step} className="flex items-center gap-1.5">
          <span className="rounded-full border bg-accent/60 px-2.5 py-1 text-[11px] font-semibold tracking-tight text-foreground">
            {step}
          </span>
          {i < steps.length - 1 ? (
            <ArrowRight aria-hidden="true" className="size-3.5 text-primary" />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ProofBadge({ status }: { status: UseCase["proofStatus"] }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.14em] text-primary uppercase">
      <Check aria-hidden="true" className="size-3" /> {status}
    </span>
  );
}

/** Homepage cards: mini-scene, plain headline, who it is for, what Replay does. */
export function UseCaseCards() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {USE_CASES.map((u) => (
        <article
          key={u.id}
          className="uc-shell group flex flex-col overflow-hidden rounded-[1.25rem] border border-border/80 bg-card"
        >
          <UseCaseScene id={u.id} />
          <div className="flex flex-1 flex-col p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <EmailTypeIcon type={USE_CASE_ICON[u.id] ?? "notification"} className="size-11" />
              <ProofBadge status={u.proofStatus} />
            </div>
            <p className="mt-4 text-[11px] leading-relaxed font-semibold tracking-[0.08em] text-primary uppercase lg:min-h-[2.125rem]">
              {u.forWhom}
            </p>
            <h3 className="mt-2.5 text-[1.1875rem] leading-[1.35] font-semibold tracking-[-0.015em] text-balance text-foreground">
              {u.headline}
            </h3>
            <p className="mt-2.5 text-[0.9375rem] leading-[1.65] text-muted-foreground">
              {u.replayDoes}
            </p>
            <Link
              to="/use-cases"
              hash={u.id}
              className="mt-auto inline-flex min-h-11 items-center justify-between gap-3 border-t border-primary/10 pt-4 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              See the {u.title.toLowerCase()} study{" "}
              <span className="grid size-8 shrink-0 place-items-center rounded-full border border-primary/20 bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none">
                <ArrowRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

/**
 * Full use-case studies: pain moment, pain points, solution, flow,
 * honest proof state and what is not proven yet. No invented customer
 * results — proof labels separate a proven path from a proven mechanism
 * and from a paid pilot.
 */
export function UseCaseDetails() {
  return (
    <div className="grid gap-6">
      {USE_CASES.map((u) => (
        <article
          key={u.id}
          id={u.id}
          className="uc-shell scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-9"
        >
          <div className="flex flex-wrap items-center gap-3">
            <EmailTypeIcon type={USE_CASE_ICON[u.id] ?? "notification"} className="size-12" />
            <p className="text-[11px] font-semibold tracking-[0.08em] text-primary uppercase">
              {u.forWhom}
            </p>
            <ProofBadge status={u.proofStatus} />
          </div>
          <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-[1.75rem]">
            {u.headline}
          </h2>
          <p className="mt-2.5 max-w-3xl leading-[1.7] text-muted-foreground">{u.replayDoes}</p>
          <div className="mt-7 grid items-start gap-7 lg:grid-cols-[1.1fr_1fr]">
            <div className="overflow-hidden rounded-2xl border border-border/70 shadow-[0_12px_32px_-20px_rgba(16,27,56,0.35)]">
              <UseCaseScene id={u.id} />
            </div>
            <div>
              <h3 className="font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                The pain moment
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{u.pain}</p>
              <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-muted-foreground">
                {u.painPoints.map((point) => (
                  <li key={point} className="flex gap-2">
                    <TriangleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary"
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-7 grid items-start gap-7 lg:grid-cols-2">
            <div>
              <h3 className="font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                How Replay solves it
              </h3>
              <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-muted-foreground">
                {u.solution.map((step) => (
                  <li key={step} className="flex gap-2">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                    {step}
                  </li>
                ))}
              </ul>
              <h3 className="mt-6 font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                The flow
              </h3>
              <div className="mt-3">
                <FlowSteps steps={u.flow} />
              </div>
            </div>
            <div>
              <CodeBlock title={u.snippetTitle} code={u.snippet} />
              <h3 className="mt-6 font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                Proof, honestly
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{u.proof}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Not yet:</strong> {u.notYet}
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
