import { useState } from "react";
import {
  Check,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Mail,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Webhook,
} from "lucide-react";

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
    label: "SMTP",
    icon: <Server />,
    code: "Host: smtp.replay.email\nPort: 587 STARTTLS\nUser: replay · Pass: rp_… (API key)",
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

/** 3D dashboard showcase (Sojib, 27 Dec 2026): tilted white-bezel device
 * with floating proof panels, in Replay's own navy/violet/mint look.
 * Example activity only — no invented counts, revenue or delivery rates. */
export function DashboardMock() {
  const nav = [
    { icon: <LayoutDashboard />, label: "Overview", active: true },
    { icon: <Mail />, label: "Email activity" },
    { icon: <Inbox />, label: "Mailbox" },
    { icon: <Globe />, label: "Domains" },
    { icon: <Webhook />, label: "Webhooks" },
    { icon: <KeyRound />, label: "API keys" },
  ];
  const rows = [
    { icon: <Mail />, t: "Welcome aboard", s: "Delivered" },
    { icon: <KeyRound />, t: "Password reset", s: "Delivered" },
    { icon: <RotateCcw />, t: "Receipt — replay ready", s: "Queued" },
  ];
  return (
    <div
      className="dash3d-scene"
      role="img"
      aria-label="Example Replay dashboard in 3D: overview with email activity, a delivered welcome email, a verified domain, and the API accepting a send. Example activity only."
    >
      <div aria-hidden="true" className="dash3d-glow" />
      <div className="dash3d-device" aria-hidden="true">
        <div className="dash3d-screen">
          <div className="dash3d-topbar">
            <span className="inline-flex items-center gap-1.5">
              <img src="/logo-icon.svg" alt="" width={64} height={64} className="h-5 w-5 object-contain" />
              <img src="/logo-wordmark-black.svg" alt="" width={856} height={176} className="h-4 w-auto" />
            </span>
            <span className="dash3d-url">replay.email/overview</span>
            <span className="dash3d-example">Example activity</span>
          </div>
          <div className="dash3d-body">
            <div className="dash3d-sidebar">
              {nav.map((n) => (
                <span key={n.label} className={n.active ? "dash3d-nav dash3d-nav-active" : "dash3d-nav"}>
                  <span className="dash3d-nav-icon">{n.icon}</span>
                  <span className="dash3d-nav-label">{n.label}</span>
                </span>
              ))}
              <span className="dash3d-side-note">Powered by Replay</span>
            </div>
            <div className="dash3d-main">
              <div className="dash3d-kpis">
                {[
                  ["Accepted", "API + mailbox"],
                  ["Delivered", "Proof in log"],
                  ["Attention", "Bounce · complaint"],
                ].map(([t, s]) => (
                  <div key={t} className="dash3d-kpi">
                    <span className="dash3d-kpi-title">{t}</span>
                    <span className="dash3d-kpi-sub">{s}</span>
                  </div>
                ))}
              </div>
              <div className="dash3d-chart-card">
                <div className="dash3d-chart-head">
                  <span>Sending activity</span>
                  <span className="dash3d-chart-legend">
                    <i className="dash3d-dot-primary" /> Sent <i className="dash3d-dot-mint" /> Delivered
                  </span>
                </div>
                <svg viewBox="0 0 320 92" className="dash3d-chart" focusable="false">
                  {[18, 42, 66].map((y) => (
                    <line key={y} x1="0" x2="320" y1={y} y2={y} className="dash3d-gridline" />
                  ))}
                  {[
                    [22, 26],
                    [58, 40],
                    [94, 32],
                    [130, 52],
                    [166, 44],
                    [202, 62],
                    [238, 54],
                    [274, 70],
                  ].map(([x, h], i) => (
                    <rect
                      key={x}
                      x={x}
                      y={92 - (h ?? 0)}
                      width="16"
                      height={h}
                      rx="3"
                      className={i % 2 ? "dash3d-bar-mint" : "dash3d-bar-primary"}
                    />
                  ))}
                  <polyline
                    points="8,66 48,38 88,58 128,30 168,48 208,24 248,40 288,16 316,28"
                    className="dash3d-line"
                  />
                  <polyline
                    points="8,74 48,52 88,64 128,44 168,56 208,36 248,50 288,30 316,38"
                    className="dash3d-line-mint"
                  />
                </svg>
              </div>
              <div className="dash3d-rows">
                {rows.map((r) => (
                  <div key={r.t} className="dash3d-row">
                    <span className="dash3d-row-icon">{r.icon}</span>
                    <span className="dash3d-row-title">{r.t}</span>
                    <span className={r.s === "Delivered" ? "dash3d-status" : "dash3d-status dash3d-status-queued"}>
                      {r.s === "Delivered" ? <Check /> : null}
                      {r.s}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="dash3d-float dash3d-float-proof">
          <span className="dash3d-float-icon">
            <Check />
          </span>
          <span>
            <strong>Delivery proof</strong>
            <small>Welcome aboard · Delivered</small>
          </span>
        </div>
        <div className="dash3d-float dash3d-float-domain">
          <span className="dash3d-float-icon dash3d-float-icon-navy">
            <ShieldCheck />
          </span>
          <span>
            <strong>Domain verified</strong>
            <small>SPF · DKIM · DMARC</small>
          </span>
        </div>
        <div className="dash3d-float dash3d-float-api">
          <code>POST /api/public/emails</code>
          <span>
            <Check /> 200 accepted
          </span>
        </div>
      </div>
      <div aria-hidden="true" className="dash3d-base" />
      <div aria-hidden="true" className="dash3d-shadow" />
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
                "SMTP submission",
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
