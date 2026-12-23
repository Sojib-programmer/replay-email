import { useState } from "react";
import { Globe, KeyRound, Mail, RotateCcw, Send, Server, ShieldCheck, Webhook } from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { IconChip } from "@/components/icon-chip";
import { tablistKeyDown } from "@/lib/tablist-keys";
import { cn } from "@/lib/utils";

const TABS = [
  {
    id: "api",
    label: "API",
    icon: <Send />,
    code: 'POST /api/public/emails\n{ "from": "Acme <hello@acme.com>",\n  "to": "ada@example.com",\n  "subject": "Welcome aboard" }',
  },
  {
    id: "smtp",
    label: "SMTP (roadmap)",
    icon: <Server />,
    code: "# Roadmap — not available yet\n# Use the HTTP API today",
  },
  {
    id: "webhooks",
    label: "Webhooks",
    icon: <Webhook />,
    code: 'POST your-endpoint\nX-Replay-Signature: sha256=…\n{ "type": "email.sent" }',
  },
  {
    id: "domains",
    label: "Domains",
    icon: <Globe />,
    code: "TXT  replay-verify=…\nSPF · DKIM · DMARC aligned\nVerified sender domain",
  },
] as const;

export function DashboardMock() {
  return (
    <div className="glass rounded-2xl border p-5 shadow-2xl shadow-primary/15">
      <p className="mb-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">Example activity</p>
      <div className="flex items-center gap-2" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-primary" />
        <span className="size-2.5 rounded-full bg-mint" />
        <span className="size-2.5 rounded-full bg-navy" />
        <span className="ml-2 font-mono text-xs text-muted-foreground">replay.email/overview</span>
      </div>
      <div className="mt-5 grid gap-3">
        {[
          { icon: <Mail />, t: "Welcome aboard", s: "sent" },
          { icon: <KeyRound />, t: "Password reset", s: "sent" },
          { icon: <RotateCcw />, t: "Receipt — replay ready", s: "queued" },
        ].map((r) => (
          <div
            key={r.t}
            className="glass-panel flex items-center gap-3 rounded-xl border px-4 py-3"
          >
            <IconChip className="icon-tile size-10 rounded-xl [&_svg]:size-5">{r.icon}</IconChip>
            <span className="flex-1 text-sm font-medium">{r.t}</span>
            <span className="status-dot" aria-hidden="true" />
            <span className="font-mono text-xs text-muted-foreground">{r.s}</span>
          </div>
        ))}
      </div>
      <p className="typing mt-4 font-mono text-xs text-muted-foreground">
        POST /api/public/emails → 200 accepted
      </p>
    </div>
  );
}

export function Showcase({ snippet }: { snippet: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("api");
  const active = TABS.find((t) => t.id === tab) ?? TABS[0];
  return (
    <section aria-label="Product showcase" className="showcase relative overflow-x-clip py-10">
      <div aria-hidden="true" className="orb orb-a" />
      <div aria-hidden="true" className="orb orb-b" />
      <div className="relative grid items-center gap-8 lg:grid-cols-2">
        <CodeBlock code={snippet} title="POST /api/public/emails" />
        <div>
          <h2 className="text-3xl font-semibold">One API. A clear delivery trail.</h2>
          <div
            role="tablist"
            aria-label="Sending surfaces"
            onKeyDown={tablistKeyDown}
            className="mt-5 flex flex-wrap gap-2"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                id={`showcase-tab-${t.id}`}
                role="tab"
                aria-selected={tab === t.id}
                aria-controls="showcase-panel"
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
                  tab === t.id
                    ? "bg-gradient-corporate text-white shadow-md shadow-primary/25"
                    : "glass-panel hover:bg-accent",
                )}
              >
                <span className="[&_svg]:size-4">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
          <pre
            id="showcase-panel"
            role="tabpanel"
            aria-labelledby={`showcase-tab-${tab}`}
            tabIndex={0}
            className="glass-dark mt-4 overflow-x-auto rounded-xl border p-5 font-mono text-[13px] leading-relaxed text-white"
          >
            {active.code}
          </pre>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <IconChip className="size-8 rounded-lg [&_svg]:size-4">
              <ShieldCheck />
            </IconChip>
            Hashed API keys · signed webhooks · verified domains
          </p>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="marquee glass-panel mt-10 overflow-hidden rounded-full border py-2.5"
      >
        <div className="marquee-track flex gap-8 whitespace-nowrap text-sm font-medium text-muted-foreground">
          {Array.from({ length: 2 }).map((_, i) => (
            <span key={i} className="flex gap-8">
              {[
                "HTTP API",
                "SMTP (roadmap)",
                "Verified domains",
                "Signed webhooks",
                "Email log",
                "Message replay",
                "Templates",
                "Suppressions",
                "Self-hosted",
                "Managed",
              ].map((x) => (
                <span key={x}>{x} ✦</span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
