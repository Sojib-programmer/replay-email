// "Powered by Interactalk" badge for the Talk to Remy widget (homepage only).
// Coded SVG per Interactalk press brand spec: blue speech bubble (#2B84F6)
// with white "T", cyan (#22D3EE) live dot, wordmark "interac" ink + "talk"
// blue, Inter ExtraBold lowercase, sharing the single "t".
export function InteractalkBadge() {
  return (
    <a
      href="https://www.interactalk.com/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Talk to Remy is powered by Interactalk"
      data-interactalk-badge
      className="fixed right-4 bottom-20 z-30 flex min-h-11 items-center gap-1.5 rounded-full border border-border/70 bg-white/95 py-1.5 pr-3 pl-2.5 shadow-[0_10px_30px_-12px_rgba(4,16,20,0.45)] backdrop-blur transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#2B84F6] focus-visible:outline-none sm:right-6 sm:bottom-24"
    >
      <span className="text-[11px] font-medium tracking-wide text-[#041014]/60">Powered by</span>
      <svg viewBox="0 0 118 24" className="h-5 w-auto" role="img" aria-label="Interactalk">
        {/* speech bubble */}
        <path
          d="M4 3h13a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-4.5 3.6V17H4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"
          fill="#2B84F6"
        />
        {/* white T */}
        <path d="M6.2 7.2h8.6v2.4h-3.1v5.2H9.3V9.6H6.2Z" fill="#FFFFFF" />
        {/* cyan live dot */}
        <circle cx="19.4" cy="4.4" r="2.1" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="0.8" />
        {/* wordmark: interac (ink) + talk (blue), one shared t */}
        <text
          x="25"
          y="17.5"
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="800"
          fontSize="14.5"
          letterSpacing="-0.6"
        >
          <tspan fill="#041014">interac</tspan>
          <tspan fill="#2B84F6">talk</tspan>
        </text>
      </svg>
    </a>
  );
}
