/**
 * Coded SVG scene per use case: pain point -> Replay flow -> outcome.
 * Navy/indigo/mint premium brand grade, unique center motif per case.
 * Decorative; the surrounding copy carries the meaning.
 */
const MOTIFS: Record<string, string> = {
  authentication:
    "M0 -34 a26 26 0 1 1 0 52 a26 26 0 1 1 0 -52 M18 14 L52 48 M38 34 l14 -14 M50 46 l12 -12",
  "saas-onboarding":
    "M0 -52 C26 -26 30 8 18 40 L-18 40 C-30 8 -26 -26 0 -52 M-18 22 L-44 52 L-14 48 M18 22 L44 52 L14 48 M0 40 v18",
  ecommerce: "M-40 -18 h80 l-8 66 h-64 Z M-18 -18 a18 18 0 0 1 36 0",
  "invoices-payments":
    "M-34 -52 h68 v104 l-12 -10 l-12 10 l-12 -10 l-10 10 l-10 -10 l-12 10 Z M-18 -22 h36 M-18 2 h36 M-18 26 h22",
  "product-notifications":
    "M0 -52 a38 38 0 0 1 38 38 c0 26 10 34 16 40 h-108 c6 -6 16 -14 16 -40 a38 38 0 0 1 38 -38 M-14 44 a14 14 0 0 0 28 0",
  "alerts-monitoring":
    "M-44 34 a44 44 0 0 1 88 0 Z M0 -52 v-14 M-40 -38 l-12 -12 M40 -38 l12 -12 M-54 50 h108",
  "marketplace-messages": "M-52 -40 h104 v66 h-64 l-26 24 v-24 h-14 Z M-30 -12 h60 M-30 10 h40",
};

export function UseCaseScene({ id, title }: { id: string; title: string }) {
  const gid = `uc-${id}`;
  const motif = MOTIFS[id] ?? MOTIFS["authentication"] ?? "";
  return (
    <svg
      viewBox="0 0 800 340"
      role="img"
      aria-label={`${title}: pain point, Replay flow and outcome`}
      className="aspect-[800/340] w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${gid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B1430" />
          <stop offset="55%" stopColor="#101B38" />
          <stop offset="100%" stopColor="#2A2370" />
        </linearGradient>
        <linearGradient id={`${gid}-ac`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8B85FF" />
          <stop offset="60%" stopColor="#635BFF" />
          <stop offset="100%" stopColor="#28C9A8" />
        </linearGradient>
        <radialGradient id={`${gid}-gl`} cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#635BFF" stopOpacity=".5" />
          <stop offset="60%" stopColor="#28C9A8" stopOpacity=".14" />
          <stop offset="100%" stopColor="#101B38" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="340" fill={`url(#${gid}-bg)`} />
      <rect width="800" height="340" fill={`url(#${gid}-gl)`} />
      <g fill="#FFFFFF">
        {Array.from({ length: 30 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 137 + 40) % 760}
            cy={(i * 71 + 24) % 300}
            r={i % 5 === 0 ? 2.2 : 1.2}
            opacity={0.22 + (i % 4) * 0.15}
          />
        ))}
      </g>

      {/* Pain: dimmed envelope with warning mark */}
      <g transform="translate(140 158)">
        <rect
          x="-78"
          y="-52"
          width="156"
          height="104"
          rx="16"
          fill="rgba(255,255,255,.06)"
          stroke="#FFFFFF"
          strokeOpacity=".35"
          strokeWidth="4"
        />
        <path
          d="M-78 -34 L0 22 L78 -34"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity=".4"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <circle cx="66" cy="-52" r="24" fill="#101B38" stroke="#F5B544" strokeWidth="4" />
        <path d="M66 -66 v18 M66 -38 v2" stroke="#F5B544" strokeWidth="6" strokeLinecap="round" />
      </g>
      <text
        x="140"
        y="292"
        textAnchor="middle"
        fill="#FFFFFF"
        fillOpacity=".65"
        fontFamily="JetBrains Mono, monospace"
        fontSize="17"
        letterSpacing="4"
      >
        PAIN
      </text>

      {/* Flow arrows */}
      <g
        stroke={`url(#${gid}-ac)`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M238 158 h62" strokeDasharray="2 12" />
        <path d="M286 140 l20 18 l-20 18" />
        <path d="M500 158 h62" strokeDasharray="2 12" />
        <path d="M548 140 l20 18 l-20 18" />
      </g>

      {/* Replay flow: orbit + unique motif */}
      <g transform="translate(400 158)">
        <ellipse
          rx="118"
          ry="78"
          fill="none"
          stroke={`url(#${gid}-ac)`}
          strokeWidth="4"
          strokeDasharray="3 12"
          strokeLinecap="round"
          opacity=".8"
        />
        <circle r="72" fill="rgba(99,91,255,.2)" stroke={`url(#${gid}-ac)`} strokeWidth="4" />
        <path
          d={motif}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="scale(.82)"
        />
        <circle cx="104" cy="-58" r="9" fill="#28C9A8" />
      </g>
      <text
        x="400"
        y="292"
        textAnchor="middle"
        fill="#28C9A8"
        fontFamily="JetBrains Mono, monospace"
        fontSize="17"
        letterSpacing="4"
      >
        REPLAY FLOW
      </text>

      {/* Outcome: delivered inbox with check */}
      <g transform="translate(660 158)">
        <rect
          x="-78"
          y="-52"
          width="156"
          height="104"
          rx="16"
          fill="rgba(40,201,168,.14)"
          stroke={`url(#${gid}-ac)`}
          strokeWidth="4"
        />
        <path
          d="M-78 -34 L0 22 L78 -34"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <circle cx="66" cy="-52" r="24" fill="#28C9A8" />
        <path
          d="M54 -52 l9 9 l16 -18"
          fill="none"
          stroke="#0B1430"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <text
        x="660"
        y="292"
        textAnchor="middle"
        fill="#FFFFFF"
        fillOpacity=".85"
        fontFamily="JetBrains Mono, monospace"
        fontSize="17"
        letterSpacing="4"
      >
        OUTCOME
      </text>

      {/* Replay credit */}
      <g fontFamily="Inter, sans-serif">
        <rect
          x="28"
          y="24"
          width="34"
          height="25"
          rx="7"
          fill="none"
          stroke={`url(#${gid}-ac)`}
          strokeWidth="4"
        />
        <path
          d="M30 30 l15 11 l15 -11"
          fill="none"
          stroke="#28C9A8"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <text x="72" y="45" fill="#FFFFFF" fontSize="23" fontWeight="700">
          Replay
        </text>
      </g>
    </svg>
  );
}
