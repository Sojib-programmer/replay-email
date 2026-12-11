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
import { IconChip } from "@/components/icon-chip";
import { UseCaseScene } from "@/components/use-case-scene";

type UseCase = {
  id: string;
  icon: LucideIcon;
  title: string;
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
    pain: "Welcome and activation emails set the first impression, but a shared sending pool means another sender's behavior can hurt your reputation.",
    flow: [
      "Account created",
      "Welcome email queued",
      "Delivered from your IP",
      "Log + webhook tracked",
    ],
    example:
      "Welcome, verify-email and getting-started messages from your own verified domain, replayable from the message log when delivery fails.",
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
    pain: "Buyer-seller messages, offer updates and dispute notices carry trust; losing one can lose the transaction.",
    flow: [
      "Message posted",
      "Counterparty notified",
      "Delivery state tracked",
      "Replay if it fails",
    ],
    example:
      "Marketplace notifications sent from your verified domain, with failed messages replayable instead of lost.",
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

/** Compact premium cards for the homepage; full detail lives on /use-cases. */
export function UseCaseCards() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {USE_CASES.map((u) => (
        <article
          key={u.id}
          className="feature-card glass-card flex flex-col overflow-hidden rounded-2xl border"
        >
          <UseCaseScene id={u.id} title={u.title} />
          <div className="flex flex-1 flex-col p-6">
            <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
              <u.icon />
            </IconChip>
            <h3 className="mt-5 text-[17px] font-semibold tracking-tight text-foreground">
              {u.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{u.pain}</p>
            <div className="mt-4">
              <FlowSteps steps={u.flow} />
            </div>
            <Link
              to="/use-cases"
              hash={u.id}
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              See the flow <ArrowRight aria-hidden="true" className="size-4" />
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
          className="feature-card glass-card scroll-mt-28 rounded-3xl border p-6 sm:p-8"
        >
          <div className="flex items-start gap-4">
            <IconChip className="icon-tile size-14 shrink-0 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
              <u.icon />
            </IconChip>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">{u.title}</h2>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">The pain: </span>
                {u.pain}
              </p>
            </div>
          </div>
          <div className="mt-6 overflow-hidden rounded-2xl border shadow-lg shadow-primary/10">
            <UseCaseScene id={u.id} title={u.title} />
          </div>
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
                How Replay handles it
              </h3>
              <div className="mt-3">
                <FlowSteps steps={u.flow} />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{u.example}</p>
            </div>
            <CodeBlock title={u.snippetTitle} code={u.snippet} />
          </div>
        </article>
      ))}
    </div>
  );
}
