import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  KeyRound,
  MessagesSquare,
  ReceiptText,
  Rocket,
  ShoppingBag,
  Siren,
  type LucideIcon,
} from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { UseCaseScene } from "@/components/use-case-scene";

type UseCase = {
  id: string;
  icon: LucideIcon;
  title: string;
  headline: string;
  forWhom: string;
  replayDoes: string;
  pain: string;
  flow: string[];
  example: string;
  snippetTitle: string;
  snippet: string;
};

const USE_CASES: UseCase[] = [
  {
    id: "authentication",
    icon: KeyRound,
    title: "Authentication email",
    headline: "Sign-in codes your users can actually find",
    forWhom: "For apps with OTP, reset and magic-link login",
    replayDoes:
      "Replay sends from your verified domain and logs every code, so support can check what went out.",
    pain: "OTP codes, password resets and magic links are useless if they arrive late, land in spam, or disappear into a provider queue you cannot inspect.",
    flow: [
      "User requests sign-in",
      "Your app calls Replay",
      "Code sent from your domain",
      "Webhook confirms state",
    ],
    example:
      "A one-time code or reset link sent the moment it is requested, with the message stored in your log if a user says it never arrived.",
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
    title: "SaaS onboarding",
    headline: "Welcome email that starts activation",
    forWhom: "For SaaS teams onboarding new workspaces",
    replayDoes:
      "Replay sends welcome and verify email from your domain, with webhooks when state changes.",
    pain: "Welcome and activation emails set the first impression, but a shared sending pool means another sender's behavior can hurt your reputation.",
    flow: [
      "Account created",
      "Welcome email queued",
      "Sent from your domain",
      "Log + webhook tracked",
    ],
    example:
      "Welcome, verify-email and getting-started messages from your own verified domain, visible in the message log when sending fails.",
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
    pain: "Order confirmations, shipping updates and receipts are support tickets waiting to happen when customers cannot find them.",
    flow: ["Order placed", "Confirmation sent", "Shipment update sent", "Receipt in message log"],
    example:
      "Every order, dispatch and receipt email recorded with payload and status, so support can see exactly what was sent and when.",
    snippetTitle: "POST /api/public/emails",
    snippet: `{
  "from": "Your Store <orders@yourstore.com>",
  "to": "customer@example.com",
  "subject": "Order #1042 confirmed",
  "html": "<p>Thanks for your order. Your receipt is attached to this email.</p>"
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
    pain: "A missed invoice or failed-payment alert becomes late revenue, and hosted providers rarely show you the full message afterwards.",
    flow: [
      "Invoice issued",
      "Replay sends alert",
      "Signed webhook returns",
      "Billing system updates",
    ],
    example:
      "Invoice, payment-failed and renewal emails tied back to your billing system through signed webhooks on every state change.",
    snippetTitle: "Webhook event",
    snippet: `{
  "type": "email.sent",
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
    pain: "Mentions, approvals and activity digests lose their value when they are delayed, duplicated, or silently dropped.",
    flow: [
      "Event happens in app",
      "Notification queued",
      "Sent from your stack",
      "Status in dashboard",
    ],
    example:
      "Product events turned into email through one API call, with queue and log visibility instead of a black box.",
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
    pain: "Downtime and threshold alerts must leave your infrastructure fast — and you need proof they were sent when an incident is reviewed.",
    flow: [
      "Monitor detects issue",
      "Alert sent via API",
      "On-call inbox notified",
      "Log kept for review",
    ],
    example:
      "Incident and threshold alerts sent from infrastructure you control, with a stored record for post-incident review.",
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
    replayDoes:
      "Replay notifies the other side from your domain and keeps failed sends replayable.",
    pain: "Buyer-seller messages, offer updates and dispute notices carry trust; losing one can lose the transaction.",
    flow: [
      "Message posted",
      "Counterparty notified",
      "Delivery state tracked",
      "Replay if it fails",
    ],
    example:
      "Marketplace notifications sent from your verified domain, with failed messages kept in the log instead of lost.",
    snippetTitle: "Webhook event",
    snippet: `{
  "type": "email.failed",
  "data": { "to": "seller@example.com", "subject": "New offer on your listing" }
}`,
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
            <p className="text-[11px] leading-relaxed font-semibold tracking-[0.08em] text-primary/85 uppercase lg:min-h-[2.125rem]">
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
              className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-4 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              See {u.title.toLowerCase()}{" "}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

/** Full use-case detail: pain, Replay flow, example and a short snippet. */
export function UseCaseDetails() {
  return (
    <div className="grid gap-6">
      {USE_CASES.map((u) => (
        <article
          key={u.id}
          id={u.id}
          className="uc-shell scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-9"
        >
          <p className="text-[11px] font-semibold tracking-[0.08em] text-primary/85 uppercase">
            {u.forWhom}
          </p>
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
                The problem
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{u.pain}</p>
              <h3 className="mt-5 font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                What Replay does
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{u.example}</p>
            </div>
          </div>
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                The flow
              </h3>
              <div className="mt-3">
                <FlowSteps steps={u.flow} />
              </div>
            </div>
            <CodeBlock title={u.snippetTitle} code={u.snippet} />
          </div>
        </article>
      ))}
    </div>
  );
}
