import { Check, Clock, Globe, Inbox, KeyRound, LayoutDashboard, Mail, ScrollText, Webhook } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Coded dashboard panels for pillar pages — one useful thing at a time.
 * Example activity only: no invented numbers.
 * Homepage keeps the 3D hero device; these flat panels live on pillar pages.
 */
export type DashboardVariant = "overview" | "activity" | "domains" | "mailbox" | "webhooks" | "keys";

const NAV: { id: DashboardVariant; label: string; icon: ReactNode }[] = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard className="size-3.5" /> },
  { id: "activity", label: "Email activity", icon: <ScrollText className="size-3.5" /> },
  { id: "mailbox", label: "Mailbox", icon: <Inbox className="size-3.5" /> },
  { id: "domains", label: "Domains", icon: <Globe className="size-3.5" /> },
  { id: "webhooks", label: "Webhooks", icon: <Webhook className="size-3.5" /> },
  { id: "keys", label: "API keys", icon: <KeyRound className="size-3.5" /> },
];

function Badge({ tone, children }: { tone: "ok" | "wait" | "info"; children: ReactNode }) {
  const cls =
    tone === "ok"
      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
      : tone === "wait"
        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
        : "bg-primary/10 text-primary";
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{children}</span>;
}

function Row({ title, sub, right }: { title: string; sub: string; right: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-foreground">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{sub}</p>
      </div>
      {right}
    </div>
  );
}

const PANELS: Record<DashboardVariant, { heading: string; body: ReactNode }> = {
  overview: {
    heading: "Overview",
    body: (
      <>
        <div className="grid grid-cols-3 gap-2">
          {["Accepted", "Delivered", "Needs attention"].map((l) => (
            <div key={l} className="rounded-lg border border-border/60 bg-muted/40 p-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">{l}</p>
              <p className="mt-1 flex items-center gap-1 text-[13px] font-semibold text-foreground">
                <Check className="size-3.5 text-emerald-500" /> Live
              </p>
            </div>
          ))}
        </div>
        <Row title="Getting started" sub="Verify domain → create key → first send" right={<Badge tone="info">Checklist</Badge>} />
        <Row title="Recent activity" sub="Latest sends and their states" right={<Badge tone="ok"><Check className="size-3" /> Delivered</Badge>} />
      </>
    ),
  },
  activity: {
    heading: "Email activity",
    body: (
      <>
        <Row title="Welcome email" sub="hello@yourapp.com → new user" right={<Badge tone="ok"><Check className="size-3" /> Delivered</Badge>} />
        <Row title="Password reset" sub="support@yourapp.com → user" right={<Badge tone="ok"><Check className="size-3" /> Delivered</Badge>} />
        <Row title="Payment receipt" sub="billing@yourapp.com → customer" right={<Badge tone="wait"><Clock className="size-3" /> Queued</Badge>} />
        <p className="pt-2 text-xs text-muted-foreground">Open any message: payload, recipients, timeline, failure reason.</p>
      </>
    ),
  },
  domains: {
    heading: "Domains",
    body: (
      <>
        <Row title="tx.yourapp.com" sub="Ownership · DKIM · MAIL FROM" right={<Badge tone="ok"><Check className="size-3" /> Verified</Badge>} />
        <Row title="SPF record" sub="Publish at your DNS host" right={<Badge tone="info">Publish</Badge>} />
        <Row title="DMARC record" sub="Monitor first, tighten later" right={<Badge tone="info">Publish</Badge>} />
        <p className="pt-2 text-xs text-muted-foreground">Guided setup for 16 DNS hosts. Root mail stays untouched.</p>
      </>
    ),
  },
  mailbox: {
    heading: "Mailbox",
    body: (
      <>
        <Row title="Sent" sub="hello@yourapp.com" right={<Badge tone="ok"><Check className="size-3" /> Delivered</Badge>} />
        <Row title="Drafts" sub="Saved, finish later" right={<Badge tone="info">Draft</Badge>} />
        <Row title="Search & threads" sub="Find any mail fast" right={<Badge tone="info">Live</Badge>} />
        <p className="pt-2 text-xs text-muted-foreground">Webmail for people. Receiving is a managed pilot, not self-serve yet.</p>
      </>
    ),
  },
  webhooks: {
    heading: "Webhooks",
    body: (
      <>
        <Row title="email.delivered" sub="Signed event to your endpoint" right={<Badge tone="ok"><Check className="size-3" /> 200</Badge>} />
        <Row title="email.bounced" sub="Suppression added automatically" right={<Badge tone="info">Signed</Badge>} />
        <Row title="Delivery log" sub="Attempts, retries, circuit breaker" right={<Badge tone="info">Logged</Badge>} />
        <p className="pt-2 text-xs text-muted-foreground">HMAC-SHA256 signatures with timestamps. Verify before you trust.</p>
      </>
    ),
  },
  keys: {
    heading: "API keys",
    body: (
      <>
        <Row title="First key" sub="Shown once, stored hashed" right={<Badge tone="ok"><Check className="size-3" /> Active</Badge>} />
        <Row title="MCP connection" sub="OAuth scopes you approve" right={<Badge tone="info">OAuth</Badge>} />
        <Row title="Revoke anytime" sub="Disconnect kills the token" right={<Badge tone="info">Control</Badge>} />
        <p className="pt-2 text-xs text-muted-foreground">One key for API, SDK, CLI and SMTP. Agents use OAuth, no key sharing.</p>
      </>
    ),
  },
};

export function DashboardPanel({ variant, className = "" }: { variant: DashboardVariant; className?: string }) {
  const panel = PANELS[variant];
  return (
    <div
      data-dashboard-panel={variant}
      className={`overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/5 ${className}`}
      role="img"
      aria-label={`Replay dashboard ${panel.heading} — example activity`}
    >
      <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-red-400/70" aria-hidden="true" />
        <span className="size-2.5 rounded-full bg-amber-400/70" aria-hidden="true" />
        <span className="size-2.5 rounded-full bg-emerald-400/70" aria-hidden="true" />
        <span className="ml-2 truncate text-xs text-muted-foreground">replay.email/{variant === "activity" ? "emails" : variant}</span>
        <span className="ml-auto shrink-0 text-[11px] font-medium text-muted-foreground">Example activity</span>
      </div>
      <div className="grid grid-cols-[128px_1fr] max-sm:grid-cols-[44px_1fr]">
        <nav aria-hidden="true" className="border-r border-border/60 bg-muted/30 p-2">
          {NAV.map((n) => (
            <p
              key={n.id}
              className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs ${n.id === variant ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground"}`}
            >
              {n.icon}
              <span className="max-sm:hidden">{n.label}</span>
            </p>
          ))}
          <p className="mt-3 flex items-center gap-1.5 px-2 text-[11px] text-muted-foreground max-sm:hidden">
            <Mail className="size-3.5" /> Powered by Replay
          </p>
        </nav>
        <div className="min-w-0 p-4">
          <h3 className="text-sm font-semibold text-foreground">{panel.heading}</h3>
          <div className="mt-2">{panel.body}</div>
        </div>
      </div>
    </div>
  );
}
