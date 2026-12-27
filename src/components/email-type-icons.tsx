import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * Replay's own coded icon set for email types (Sojib, 27 Dec 2026).
 * Fintech style: navy squircle tile, white envelope, mint/violet badge
 * glyph per type. Hand-drawn SVG paths — no icon-font, no stock art,
 * no borrowed branding. Decorative: the label next to it carries meaning.
 */
export type EmailType =
  | "otp"
  | "welcome"
  | "password-reset"
  | "invoice"
  | "order"
  | "alert"
  | "newsletter"
  | "notification"
  | "marketplace"
  | "forwarding"
  | "agent"
  | "webhook";

/** Badge glyphs drawn in a 24x24 box, centred on the badge circle. */
const GLYPHS: Record<EmailType, React.ReactNode> = {
  // key
  otp: (
    <>
      <circle cx="9.5" cy="12" r="3.2" fill="none" strokeWidth="2.1" />
      <path d="M12.2 12h6M16 12v3" fill="none" strokeWidth="2.1" strokeLinecap="round" />
    </>
  ),
  // spark / launch
  welcome: (
    <path
      d="M12 5l1.7 4.6L18.5 11l-4.8 1.4L12 17l-1.7-4.6L5.5 11l4.8-1.4z"
      fill="currentColor"
      stroke="none"
    />
  ),
  // circular reset arrow
  "password-reset": (
    <>
      <path d="M17.5 12a5.5 5.5 0 1 1-1.6-3.9" fill="none" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M18.2 4.8v3.6h-3.6" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // coin / amount
  invoice: (
    <>
      <circle cx="12" cy="12" r="6" fill="none" strokeWidth="2.1" />
      <path d="M12 8.5v7M14.2 10.2c-.5-.8-3.9-.9-3.9.8 0 2.2 3.9.9 3.9 2.7 0 1.7-3.4 1.6-3.9.7" fill="none" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  // bag
  order: (
    <>
      <path d="M7 9h10l-.8 9H7.8z" fill="none" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0" fill="none" strokeWidth="2.1" strokeLinecap="round" />
    </>
  ),
  // bell
  alert: (
    <>
      <path d="M12 6a4.5 4.5 0 0 1 4.5 4.5c0 3 1 4 1.7 4.7H5.8c.7-.7 1.7-1.7 1.7-4.7A4.5 4.5 0 0 1 12 6z" fill="none" strokeWidth="2.1" strokeLinejoin="round" />
      <circle cx="12" cy="18" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  // newspaper lines
  newsletter: (
    <>
      <rect x="6" y="7" width="10" height="11" rx="1.6" fill="none" strokeWidth="2.1" />
      <path d="M8.8 10.5h4.4M8.8 13.5h4.4" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      <path d="M16 10h1.6A1.4 1.4 0 0 1 19 11.4V17a1.6 1.6 0 0 1-1.6 1.6H16" fill="none" strokeWidth="2" />
    </>
  ),
  // dot + waves
  notification: (
    <>
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
      <path d="M8.8 8.8a4.5 4.5 0 0 0 0 6.4M15.2 8.8a4.5 4.5 0 0 1 0 6.4" fill="none" strokeWidth="2.1" strokeLinecap="round" />
    </>
  ),
  // chat bubbles
  marketplace: (
    <>
      <path d="M6 7h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9l-3.4 2.6V9A2 2 0 0 1 6 7z" fill="none" strokeWidth="2.1" strokeLinejoin="round" />
      <circle cx="9" cy="11" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="11" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  // forward arrow out of tray
  forwarding: (
    <>
      <path d="M5 13.5 15.5 6l-2.2 10.5-3-3.4z" fill="none" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M10.3 13.1 15.5 6" fill="none" strokeWidth="2.1" strokeLinecap="round" />
    </>
  ),
  // agent node
  agent: (
    <>
      <circle cx="12" cy="9" r="3" fill="none" strokeWidth="2.1" />
      <path d="M6.5 18.5a5.5 5.5 0 0 1 11 0" fill="none" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="12" cy="9" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  // webhook hook
  webhook: (
    <>
      <path d="M9 5a4 4 0 1 0 4 4" fill="none" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="9" cy="5" r="1.6" fill="currentColor" stroke="none" />
      <path d="M13 9l4.5 4.5M17.5 9v4.5H13" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

export function EmailTypeIcon({
  type,
  className,
}: {
  type: EmailType;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const tile = `et-tile-${uid}`;
  const badge = `et-badge-${uid}`;
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      data-email-type-icon={type}
      className={cn("size-11 shrink-0", className)}
    >
      <defs>
        <linearGradient id={tile} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b2a52" />
          <stop offset="55%" stopColor="#101b38" />
          <stop offset="100%" stopColor="#3b2a7a" />
        </linearGradient>
        <linearGradient id={badge} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#2dd4bf" />
        </linearGradient>
      </defs>
      {/* squircle tile + inner highlight */}
      <rect x="1" y="1" width="46" height="46" rx="13" fill={`url(#${tile})`} />
      <rect x="1.75" y="1.75" width="44.5" height="44.5" rx="12.25" fill="none" stroke="#ffffff" strokeOpacity="0.22" />
      <ellipse cx="15" cy="7" rx="17" ry="8" fill="#ffffff" opacity="0.14" />
      {/* envelope */}
      <g stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <rect x="9" y="14" width="24" height="17" rx="3.5" fill="#ffffff" fillOpacity="0.08" />
        <path d="M10.5 16.5 21 24l10.5-7.5" />
      </g>
      {/* type badge */}
      <circle cx="34" cy="34" r="10.5" fill={`url(#${badge})`} stroke="#101b38" strokeWidth="2.4" />
      <g transform="translate(22 22)" stroke="#0b2e2a" color="#0b2e2a">
        {GLYPHS[type]}
      </g>
    </svg>
  );
}

/** Use-case id -> email type icon. */
export const USE_CASE_ICON: Record<string, EmailType> = {
  authentication: "otp",
  "saas-onboarding": "welcome",
  ecommerce: "order",
  "invoices-payments": "invoice",
  "product-notifications": "notification",
  "alerts-monitoring": "alert",
  "marketplace-messages": "marketplace",
  forwarding: "forwarding",
};
