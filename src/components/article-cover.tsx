/**
 * Coded SVG cover artwork per article: navy/indigo/mint gradient scenes with
 * envelope, orbit, shield and queue motifs. Unique composition per slug,
 * Replay wordmark credit inside the artwork. Decorative (aria-hidden).
 */
const SCENES: Record<string, { motif: string; hue: number; label: string }> = {
  "otp-email-not-received": { motif: "key", hue: 8, label: "OTP DELIVERY" },
  "why-self-hosted-email": { motif: "orbit", hue: 0, label: "OWN YOUR STACK" },
  "message-replay-and-recovery": { motif: "replay", hue: 18, label: "REPLAY & RECOVER" },
  "emails-going-to-spam-fix": { motif: "shield", hue: -14, label: "DELIVERABILITY" },
  "spf-dkim-dmarc-setup-guide": { motif: "key", hue: 10, label: "AUTHENTICATION" },
  "transactional-email-api-guide": { motif: "queue", hue: -8, label: "EMAIL API" },
  "self-hosted-email-vs-resend-sendgrid": { motif: "balance", hue: 24, label: "COST & CONTROL" },
  "bounce-handling-guide": { motif: "bounce", hue: -20, label: "BOUNCE HANDLING" },
  "email-deliverability-checklist": { motif: "checklist", hue: 14, label: "CHECKLIST" },
  "webhook-signing-and-idempotency": { motif: "webhook", hue: -4, label: "SIGNED WEBHOOKS" },
  "email-queue-retries-and-backoff": { motif: "retry", hue: 30, label: "QUEUES & RETRIES" },
};

function Motif({ motif, gid }: { motif: string; gid: string }) {
  const stroke = `url(#${gid}-accent)`;
  switch (motif) {
    case "shield":
    case "key":
      return (
        <g fill="none" stroke={stroke} strokeWidth="10" strokeLinejoin="round">
          <path
            d="M600 130 L760 200 V360 C760 480 690 560 600 610 C510 560 440 480 440 360 V200 Z"
            fill="rgba(99,91,255,.18)"
          />
          {motif === "key" ? (
            <>
              <circle cx="600" cy="330" r="52" />
              <path d="M600 382 V470 M600 430 h44 M600 470 h34" strokeLinecap="round" />
            </>
          ) : (
            <path d="M520 370 l58 58 l112 -128" strokeLinecap="round" />
          )}
        </g>
      );
    case "queue":
    case "retry":
      return (
        <g fill="none" stroke={stroke} strokeWidth="9">
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={1 - i * 0.28}>
              <rect
                x={430 + i * 46}
                y={190 + i * 92}
                width="340"
                height="72"
                rx="20"
                fill="rgba(40,201,168,.14)"
              />
              <path d={`M${470 + i * 46} ${226 + i * 92} h180`} strokeLinecap="round" />
            </g>
          ))}
          {motif === "retry" ? (
            <path
              d="M850 470 a90 90 0 1 1 -26 -64 M824 356 v52 h52"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M820 226 h90 M880 196 l34 30 l-34 30"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      );
    case "checklist":
      return (
        <g fill="none" stroke={stroke} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="460" y="120" width="300" height="400" rx="28" fill="rgba(99,91,255,.16)" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <path d={`M512 ${205 + i * 82} l18 18 l34 -38`} />
              <path d={`M596 ${205 + i * 82} h118`} opacity=".75" />
            </g>
          ))}
        </g>
      );
    case "balance":
      return (
        <g fill="none" stroke={stroke} strokeWidth="9" strokeLinecap="round">
          <path d="M600 150 V500 M420 520 h360" />
          <path d="M400 220 h400" />
          <path
            d="M400 220 l-70 130 h140 Z M800 220 l-70 130 h140 Z"
            fill="rgba(40,201,168,.16)"
            strokeLinejoin="round"
          />
          <circle cx="600" cy="150" r="22" fill="#28C9A8" stroke="none" />
        </g>
      );
    case "webhook":
      return (
        <g fill="none" stroke={stroke} strokeWidth="9">
          <circle cx="600" cy="340" r="86" fill="rgba(99,91,255,.2)" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x = 600 + Math.cos(rad) * 220;
            const y = 340 + Math.sin(rad) * 190;
            return (
              <g key={deg}>
                <path
                  d={`M600 340 L${x} ${y}`}
                  opacity=".55"
                  strokeDasharray="4 14"
                  strokeLinecap="round"
                />
                <circle cx={x} cy={y} r="26" fill="rgba(40,201,168,.25)" />
              </g>
            );
          })}
          <path d="M560 340 l28 28 l54 -62" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "bounce":
      return (
        <g
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M330 480 C480 180 700 180 860 430" strokeDasharray="2 22" />
          <path d="M860 430 l-92 -6 M860 430 l-34 -84" />
          <rect x="470" y="400" width="260" height="150" rx="22" fill="rgba(99,91,255,.18)" />
          <path d="M470 430 l130 84 l130 -84" />
        </g>
      );
    case "replay":
      return (
        <g
          fill="none"
          stroke={stroke}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M800 250 a230 230 0 1 0 40 150" />
          <path d="M846 320 l-6 86 l-80 -34" />
          <rect x="480" y="300" width="240" height="140" rx="20" fill="rgba(40,201,168,.16)" />
          <path d="M480 330 l120 76 l120 -76" />
        </g>
      );
    default: // orbit
      return (
        <g fill="none" stroke={stroke} strokeWidth="9">
          <ellipse
            cx="600"
            cy="340"
            rx="330"
            ry="150"
            opacity=".65"
            strokeDasharray="3 16"
            strokeLinecap="round"
          />
          <ellipse
            cx="600"
            cy="340"
            rx="330"
            ry="150"
            opacity=".35"
            transform="rotate(-24 600 340)"
          />
          <rect x="470" y="270" width="260" height="150" rx="22" fill="rgba(99,91,255,.22)" />
          <path d="M470 300 l130 82 l130 -82" strokeLinejoin="round" />
          <circle cx="920" cy="250" r="20" fill="#28C9A8" stroke="none" />
          <circle cx="300" cy="450" r="13" fill="#635BFF" stroke="none" />
          <path
            d="M760 180 l70 -84 M830 96 l-8 44 M830 96 l-42 10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
  }
}

export function ArticleCover({ slug, className }: { slug: string; className?: string }) {
  const scene = SCENES[slug] ?? { motif: "orbit", hue: 0, label: "REPLAY" };
  const gid = `cover-${slug}`;
  return (
    <svg
      viewBox="0 0 1200 630"
      role="img"
      aria-label={`Replay article cover: ${scene.label.toLowerCase()}`}
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${gid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B1430" />
          <stop offset="55%" stopColor="#101B38" />
          <stop offset="100%" stopColor="#2A2370" />
        </linearGradient>
        <linearGradient id={`${gid}-accent`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8B85FF" />
          <stop offset="60%" stopColor="#635BFF" />
          <stop offset="100%" stopColor="#28C9A8" />
        </linearGradient>
        <radialGradient id={`${gid}-glow`} cx="72%" cy="18%" r="65%">
          <stop offset="0%" stopColor="#635BFF" stopOpacity=".55" />
          <stop offset="55%" stopColor="#28C9A8" stopOpacity=".16" />
          <stop offset="100%" stopColor="#101B38" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="630" fill={`url(#${gid}-bg)`} />
      <rect width="1200" height="630" fill={`url(#${gid}-glow)`} />
      <g fill="#FFFFFF">
        {Array.from({ length: 42 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 173 + scene.hue * 7 + 60) % 1140}
            cy={(i * 97 + 40) % 560}
            r={i % 5 === 0 ? 2.6 : 1.4}
            opacity={0.25 + (i % 4) * 0.16}
          />
        ))}
      </g>
      <g stroke="#FFFFFF" opacity=".07">
        {[150, 300, 450].map((y) => (
          <path key={y} d={`M0 ${y} H1200`} />
        ))}
        {[300, 600, 900].map((x) => (
          <path key={x} d={`M${x} 0 V630`} />
        ))}
      </g>
      <Motif motif={scene.motif} gid={gid} />
      <text
        x="56"
        y="84"
        fill="#28C9A8"
        fontFamily="JetBrains Mono, monospace"
        fontSize="25"
        letterSpacing="6"
      >
        {scene.label}
      </text>
      <g fontFamily="Inter, sans-serif">
        <rect
          x="52"
          y="540"
          width="46"
          height="34"
          rx="9"
          fill="none"
          stroke={`url(#${gid}-accent)`}
          strokeWidth="5"
        />
        <path
          d="M54 548 l21 15 l21 -15"
          fill="none"
          stroke="#28C9A8"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <text x="112" y="570" fill="#FFFFFF" fontSize="34" fontWeight="700" letterSpacing="-0.5">
          Replay
        </text>
      </g>
    </svg>
  );
}
