import { useEffect, useState, type ReactNode } from "react";
import {
  AppWindow,
  Braces,
  Inbox,
  KeyRound,
  Layers,
  MailPlus,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Webhook,
  Zap,
} from "lucide-react";

import { IconChip } from "@/components/icon-chip";
import { tablistKeyDown } from "@/lib/tablist-keys";
import { cn } from "@/lib/utils";

type Step = { id: string; label: string; icon: ReactNode; detail: string };
type Mode = {
  id: string;
  label: string;
  icon: ReactNode;
  tagline: string;
  loopLabel: string;
  steps: Step[];
};

const MODES: Mode[] = [
  {
    id: "api",
    label: "HTTP API",
    icon: <Braces />,
    tagline: "One HTTPS call from your app. Replay validates, queues and delivers.",
    loopLabel: "signed webhooks back to your app",
    steps: [
      {
        id: "app",
        label: "Your App",
        icon: <AppWindow />,
        detail:
          "Your product calls one HTTPS endpoint with an API key — signup, receipt or password-reset mail, no SMTP plumbing in your codebase.",
      },
      {
        id: "api",
        label: "Replay API",
        icon: <ShieldCheck />,
        detail:
          "Replay authenticates the key (stored only as a hash) and checks the sender domain is verified before anything is accepted.",
      },
      {
        id: "queue",
        label: "Queue",
        icon: <Layers />,
        detail:
          "Accepted mail is stored with its full payload and queued, so a failure later never means the message is lost.",
      },
      {
        id: "postal",
        label: "Amazon SES (managed)",
        icon: <Server />,
        detail:
          "Managed Replay delivers via Amazon SES (eu-north-1) with DKIM, SPF/DMARC alignment and SNS bounce/complaint feedback. Self-hosted Postal is the ownership path, not the managed engine.",
      },
      {
        id: "inbox",
        label: "Inbox",
        icon: <Inbox />,
        detail:
          "The recipient inbox receives the message. Status flows back as signed webhooks, and the log keeps every state for inspection and replay.",
      },
    ],
  },
  {
    id: "smtp",
    label: "SMTP (roadmap)",
    icon: <Send />,
    tagline:
      "Roadmap: point any mail library at Replay SMTP. Not available yet — use the HTTP API today.",
    loopLabel: "delivery status back to your systems",
    steps: [
      {
        id: "client",
        label: "Your App",
        icon: <MailPlus />,
        detail:
          "Roadmap: existing code keeps speaking SMTP — change host, port and credentials. Not available yet.",
      },
      {
        id: "smtp",
        label: "SMTP Submission (roadmap)",
        icon: <KeyRound />,
        detail:
          "Roadmap: Replay will authenticate SMTP credentials over TLS and check the sender domain is verified.",
      },
      {
        id: "queue",
        label: "Queue",
        icon: <Layers />,
        detail:
          "Accepted mail is stored with its full payload and queued beside API mail, so every message shares one observable pipeline.",
      },
      {
        id: "postal",
        label: "Amazon SES (managed)",
        icon: <Server />,
        detail:
          "Managed Replay delivers via Amazon SES (eu-north-1) with DKIM, SPF/DMARC alignment and SNS bounce/complaint feedback. Self-hosted Postal is the ownership path, not the managed engine.",
      },
      {
        id: "inbox",
        label: "Inbox",
        icon: <Inbox />,
        detail:
          "The recipient inbox receives the message, with the same activity log, bounce handling and replay as API-sent mail.",
      },
    ],
  },
  {
    id: "webhooks",
    label: "Webhooks",
    icon: <Webhook />,
    tagline: "Every state change, signed and pushed to your endpoint in real time.",
    loopLabel: "inspect, retry and replay from the log",
    steps: [
      {
        id: "event",
        label: "Email Event",
        icon: <Zap />,
        detail:
          "Queued, sent, delivered, bounced or failed — each state change on a message becomes a discrete, inspectable event.",
      },
      {
        id: "sign",
        label: "Replay Signs",
        icon: <ShieldCheck />,
        detail:
          "Replay signs the payload with your webhook secret (HMAC), so your endpoint can prove the event really came from Replay.",
      },
      {
        id: "hook",
        label: "Signed Webhook",
        icon: <Webhook />,
        detail:
          "The signed event is POSTed to your endpoint with the message id, status and timestamps — no polling, no guesswork.",
      },
      {
        id: "endpoint",
        label: "Your Endpoint",
        icon: <AppWindow />,
        detail:
          "Your system verifies the signature, then updates orders, users or support tooling the moment delivery state changes.",
      },
      {
        id: "log",
        label: "Log · Replay",
        icon: <RotateCcw />,
        detail:
          "Every event stays in the log. Inspect the payload, debug your handler, and replay the message when you are ready.",
      },
    ],
  },
];

const X = [100, 300, 500, 700, 900];

export function ArchitectureFlow() {
  const [modeIndex, setModeIndex] = useState(0);
  const [active, setActive] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const paused = hoverPaused || manualPaused;
  const mode = MODES[modeIndex] ?? MODES[0]!;
  const steps = mode.steps;

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((v) => (v + 1) % steps.length), 2800);
    return () => clearInterval(t);
  }, [paused, steps.length]);

  const step = steps[active] ?? steps[0]!;
  return (
    <div
      className="glass-panel relative overflow-hidden rounded-3xl border p-5 shadow-xl shadow-primary/5 sm:p-7"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHoverPaused(false);
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 size-64 rounded-full bg-primary/10 blur-3xl"
      />
      {/* Animated mode toggle */}
      <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Architecture flow"
          onKeyDown={tablistKeyDown}
          className="glass-card relative grid grid-cols-3 rounded-2xl border p-1.5 shadow-inner"
        >
          <span
            aria-hidden="true"
            className="bg-gradient-corporate absolute top-1.5 bottom-1.5 rounded-xl shadow-lg shadow-primary/30 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            style={{
              left: `calc(${modeIndex} * (100% - 0.75rem) / 3 + 0.375rem)`,
              width: "calc((100% - 0.75rem) / 3)",
            }}
          />
          {MODES.map((m, i) => (
            <button
              key={m.id}
              type="button"
              id={`arch-tab-${m.id}`}
              role="tab"
              aria-selected={modeIndex === i}
              aria-controls="arch-panel"
              tabIndex={modeIndex === i ? 0 : -1}
              onClick={() => {
                setModeIndex(i);
                setActive(0);
              }}
              className={cn(
                "relative z-10 flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold tracking-tight whitespace-nowrap transition-colors duration-300 sm:px-5 [&_svg]:size-4",
                modeIndex === i ? "text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>
        <div className="flex max-w-sm items-start gap-3">
          <p className="text-sm leading-relaxed font-medium text-muted-foreground">
            {mode.tagline}
          </p>
          <button
            type="button"
            aria-pressed={manualPaused}
            onClick={() => setManualPaused((v) => !v)}
            className="min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap hover:bg-accent"
          >
            {manualPaused ? "Play" : "Pause"}
          </button>
        </div>
      </div>

      <div key={mode.id} id="arch-panel" role="tabpanel" aria-labelledby={`arch-tab-${mode.id}`} className="relative">
        <svg
          viewBox="0 0 1000 270"
          role="img"
          aria-label={`${mode.label} flow: ${steps.map((s) => s.label).join(", ")}`}
          className="w-full"
        >
          <defs>
            <linearGradient id="arch-grad" x1="0" x2="1">
              <stop offset="0%" stopColor="#101B38" />
              <stop offset="55%" stopColor="#635BFF" />
              <stop offset="100%" stopColor="#28C9A8" />
            </linearGradient>
          </defs>
          {X.slice(0, -1).map((x, i) => (
            <line
              key={x}
              x1={x + 52}
              y1="92"
              x2={(X[i + 1] ?? 900) - 52}
              y2="92"
              stroke="url(#arch-grad)"
              strokeWidth={active === i ? 4 : 2.5}
              strokeDasharray="7 7"
              className="arch-dash"
              style={{ transition: "stroke-width .4s ease" }}
            />
          ))}
          <path
            d="M 900 140 C 760 235, 340 235, 112 142"
            fill="none"
            stroke="#635BFF"
            strokeWidth="2"
            strokeDasharray="5 7"
            className="arch-dash"
            opacity="0.75"
          />
          <path
            d="M 500 142 C 470 205, 330 205, 308 142"
            fill="none"
            stroke="#28C9A8"
            strokeWidth="2"
            strokeDasharray="5 7"
            className="arch-dash"
            opacity="0.8"
          />
          <text
            x="505"
            y="248"
            textAnchor="middle"
            fontSize="17"
            fill="currentColor"
            opacity="0.65"
          >
            {mode.loopLabel}
          </text>
          <text
            x="405"
            y="196"
            textAnchor="middle"
            fontSize="15"
            fill="currentColor"
            opacity="0.65"
          >
            log · replay
          </text>
          <circle r="7" fill="#635BFF" className="arch-dot">
            <animateMotion
              dur="7s"
              repeatCount="indefinite"
              path="M 100 92 L 900 92 C 760 235, 340 235, 112 142"
            />
          </circle>
          {steps.map((s, i) => (
            <g key={s.id}>
              <circle
                cx={X[i]}
                cy="92"
                r={active === i ? 50 : 44}
                fill={active === i ? "url(#arch-grad)" : "var(--card)"}
                stroke="url(#arch-grad)"
                strokeWidth="2.5"
                style={{ transition: "all .45s ease" }}
              />
              <text
                x={X[i]}
                y="162"
                textAnchor="middle"
                fontSize="19"
                fontWeight={active === i ? 700 : 500}
                fill="currentColor"
              >
                {s.label}
              </text>
            </g>
          ))}
        </svg>
        <ol className="mt-1 grid grid-cols-5 gap-1 sm:gap-2">
          {steps.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={active === i}
                className={cn(
                  "flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-[11px] font-semibold transition sm:text-sm",
                  active === i
                    ? "bg-accent text-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent/60",
                )}
              >
                <IconChip
                  className={cn(
                    "size-9 rounded-xl transition [&_svg]:size-4.5",
                    active === i && "scale-110 shadow-lg shadow-primary/30",
                  )}
                >
                  {s.icon}
                </IconChip>
                {s.label}
              </button>
            </li>
          ))}
        </ol>
        <div aria-live={paused ? "polite" : "off"} className="glass-card mt-4 rounded-2xl border p-4 sm:p-5">
          <p className="flex items-center gap-2 font-bold tracking-tight">
            {active + 1}. {step.label}
            {step.id === "inbox" ? (
              <span className="ml-1 inline-flex items-center gap-1 text-sm font-normal text-muted-foreground">
                <Webhook className="size-4" /> webhooks · <RotateCcw className="size-4" /> replay
              </span>
            ) : null}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
          <div aria-hidden="true" className="mt-3 flex gap-1.5">
            {steps.map((s, i) => (
              <span
                key={s.id}
                className={cn(
                  "h-1 rounded-full transition-all duration-500 motion-reduce:transition-none",
                  i === active ? "bg-gradient-accent w-8" : "w-3 bg-border",
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
