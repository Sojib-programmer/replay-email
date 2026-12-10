import { useEffect, useState } from "react";
import { AppWindow, Inbox, Layers, RotateCcw, Server, ShieldCheck, Webhook } from "lucide-react";

import { IconChip } from "@/components/icon-chip";
import { cn } from "@/lib/utils";

const STEPS = [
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
    label: "Postal Engine",
    icon: <Server />,
    detail:
      "Your self-hosted Postal engine signs with DKIM, aligns SPF/DMARC and delivers from your server and IP — reputation stays yours.",
  },
  {
    id: "inbox",
    label: "Inbox",
    icon: <Inbox />,
    detail:
      "The recipient inbox receives the message. Status flows back as signed webhooks, and the log keeps every state for inspection and replay.",
  },
] as const;

const X = [100, 300, 500, 700, 900];

export function ArchitectureFlow() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((v) => (v + 1) % STEPS.length), 2800);
    return () => clearInterval(t);
  }, [paused]);

  const step = STEPS[active] ?? STEPS[0];
  return (
    <div
      className="glass-panel relative overflow-hidden rounded-2xl border p-5 sm:p-7"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <svg
        viewBox="0 0 1000 270"
        role="img"
        aria-label="Flow: your app to Replay API, queue, Postal engine and inbox, with webhooks back and a log and replay loop"
        className="w-full"
      >
        <defs>
          <linearGradient id="arch-grad" x1="0" x2="1">
            <stop offset="0%" stopColor="#101B38" />
            <stop offset="55%" stopColor="#635BFF" />
            <stop offset="100%" stopColor="#28C9A8" />
          </linearGradient>
        </defs>
        {/* forward connectors */}
        {X.slice(0, -1).map((x, i) => (
          <line
            key={x}
            x1={x + 52}
            y1="92"
            x2={(X[i + 1] ?? 900) - 52}
            y2="92"
            stroke="url(#arch-grad)"
            strokeWidth="2.5"
            strokeDasharray="7 7"
            className="arch-dash"
          />
        ))}
        {/* webhooks back + log/replay loop */}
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
        <text x="505" y="248" textAnchor="middle" fontSize="17" fill="currentColor" opacity="0.65">
          signed webhooks back to your app
        </text>
        <text x="405" y="196" textAnchor="middle" fontSize="15" fill="currentColor" opacity="0.65">
          log · replay
        </text>
        {/* travelling dot */}
        <circle r="7" fill="#635BFF" className="arch-dot">
          <animateMotion
            dur="7s"
            repeatCount="indefinite"
            path="M 100 92 L 900 92 C 760 235, 340 235, 112 142"
          />
        </circle>
        {STEPS.map((s, i) => (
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
      {/* node icons + tap targets */}
      <ol className="mt-1 grid grid-cols-5 gap-1 sm:gap-2">
        {STEPS.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={active === i}
              className={cn(
                "flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-[11px] font-medium transition sm:text-sm",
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
      <div aria-live="polite" className="glass-card mt-4 rounded-xl border p-4">
        <p className="flex items-center gap-2 font-semibold">
          {active + 1}. {step.label}
          {step.id === "inbox" ? (
            <span className="ml-1 inline-flex items-center gap-1 text-sm font-normal text-muted-foreground">
              <Webhook className="size-4" /> webhooks · <RotateCcw className="size-4" /> replay
            </span>
          ) : null}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
      </div>
    </div>
  );
}
