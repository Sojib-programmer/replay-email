import { ArrowRight, CheckCircle2, ChevronDown } from "lucide-react";

import { Logo } from "@/components/logo";

/** Delivered-proven MarketSync ecosystem products (narrative plan §4/§6).
 *  Ecosystem products only — never dressed as external customers, no counts. */
export const PROOF_WALL_PRODUCTS = [
  "Kyify",
  "Cyber.bd",
  "Marketplaces.bd",
  "Resale.bd",
  "Labour.bd",
  "KYC.bd",
  "Vehicle.bd",
  "DropShop",
  "Telecom.bd",
  "Foods.bd",
] as const;

export const PROOF_WALL_MAIL_TYPES = [
  "OTP code",
  "Welcome",
  "Invoice",
  "Order update",
  "Claim your profile",
  "Enquiry reply",
] as const;

export const PROOF_WALL_CHIPS = ["Your domain", "Delivery proof", "Mailbox + API"] as const;

function FlowArrow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center text-primary">
      <ChevronDown className="size-6 lg:hidden" />
      <ArrowRight className="hidden size-6 lg:block" />
    </div>
  );
}

/** Visual proof wall (plan §4): live ecosystem products -> Replay -> real mail
 *  types delivered. One reusable block for homepage, case studies and press.
 *  Plain section, no scroll-reveal gate: the proof must never sit hidden. */
export function ProofWall() {
  return (
    <section
      aria-label="Live MarketSync ecosystem products send real mail through Replay, from each product's own domain, with delivery proof."
      className="py-10 sm:py-14"
    >
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
        Real use, not a demo
      </p>
      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        The email behind our whole ecosystem — now yours.
      </h2>
      <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
        Replay runs the email behind a whole ecosystem of live products — identity, marketplaces,
        commerce and services — every day.
      </p>

      <div className="mt-8 grid items-stretch gap-4 lg:grid-cols-[1fr_auto_0.9fr_auto_1fr]">
        <div className="premium-card rounded-2xl border bg-card p-5 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <h3 className="text-sm font-semibold tracking-wide">Live products sending today</h3>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
            {PROOF_WALL_PRODUCTS.map((name) => (
              <li
                key={name}
                className="flex min-h-11 items-center justify-center rounded-xl border bg-background px-2 py-2 text-center text-sm font-semibold"
              >
                {name}
              </li>
            ))}
          </ul>
        </div>

        <FlowArrow />

        <div className="premium-card flex flex-col items-center justify-center rounded-2xl border bg-card p-6 text-center shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <Logo className="text-2xl" />
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Send from your own domain. See every delivery.
          </p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {PROOF_WALL_CHIPS.map((chip) => (
              <li
                key={chip}
                className="inline-flex min-h-11 items-center rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-primary"
              >
                {chip}
              </li>
            ))}
          </ul>
        </div>

        <FlowArrow />

        <div className="premium-card rounded-2xl border bg-card p-5 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <h3 className="text-sm font-semibold tracking-wide">Real mail types, delivered</h3>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {PROOF_WALL_MAIL_TYPES.map((mail) => (
              <li
                key={mail}
                className="flex min-h-11 flex-col justify-center gap-1 rounded-xl border bg-background px-3 py-2"
              >
                <span className="text-sm font-semibold">{mail}</span>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-success">
                  <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                  Delivered
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Disclosure: the products above are MarketSync Global ecosystem products, not external
        customers. Replay is the email infrastructure they share — each sends from its own domain,
        with a delivery log behind every message. Delivered means the receiving mail server
        accepted the message; it does not prove inbox placement or that the recipient opened it.
        Managed sending runs through Amazon SES today.
      </p>
    </section>
  );
}
