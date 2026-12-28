import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Check, ShieldCheck, X } from "lucide-react";
import { CtaBand, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "How Replay is wiring its plan billing through Airexpay in controlled early access: hosted payment links, verified-payment activation, honest limits, and what is not proven yet. No customer payment has settled through this rail yet.";

export const Route = createFileRoute("/use-cases_/billing-with-airexpay")({
  head: () => ({
    ...seo(
      "/use-cases/billing-with-airexpay",
      "Email that proves delivery. Billing that proves payment. — Replay × Airexpay",
      d,
    ),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
          { name: "Billing with Airexpay", path: "/use-cases/billing-with-airexpay" },
        ]),
      ),
    ],
  }),
  component: Page,
});

const STATUS = [
  { step: "Airexpay rail in Replay billing code + UI", state: "Built — gated internal, labelled “Airexpay (verification)”" },
  { step: "Exact USD pricing wired", state: "Launch $9 · Starter $19 · Growth $49 · credit packs $5 / $10" },
  { step: "Merchant verification", state: "Pending — customer checkout stays closed until approved" },
  { step: "Hosted checkout links configured", state: "Pending — unset links fall back to an honest invoice request, never a fake checkout" },
  { step: "Test payment + activation proof", state: "Pending — no payment has settled through this rail yet" },
  { step: "Settlement to Replay", state: "Not proven yet" },
  { step: "Customer-live", state: "No — controlled early access only" },
] as const;

const HOW = [
  {
    title: "Hosted payment link per plan",
    body: "Each Replay plan gets its own Airexpay hosted payment link. The customer pays on Airexpay's pay page; Replay never touches card details and never builds its own checkout.",
  },
  {
    title: "Activation only on verified payment",
    body: "A plan activates only when the payment is verified settled — exact plan, rail, amount and currency must match, and a duplicate event is a no-op. A redirect, screenshot or email is never proof of payment.",
  },
  {
    title: "Honest fallback, no fake checkout",
    body: "Until verification, a test payment and settlement are proven, the Airexpay option in Billing is labelled as verification-stage. If a checkout link is not configured, Billing offers an invoice request instead of pretending checkout is live.",
  },
  {
    title: "Email stays Replay's job",
    body: "Billing and invoice emails still send from Replay's own official address through Replay itself. Airexpay is the billing rail; Replay is the email partner. Each brand stands alone.",
  },
] as const;

const PROVES = [
  "The rail exists in production code: exact-match activation, duplicate-event no-op, and honest invoice fallback are built and tested.",
  "Replay can add a billing rail without building billing — hosted links plus verified-payment activation reuse the same entitlement path as existing rails.",
  "The go-live gate is explicit: verification approved, a real test payment chain, and settlement confirmed before customers are invited to pay this way.",
] as const;

const LIMITS = [
  "No customer payment has settled through Airexpay yet — this page is an early-access record, not a revenue claim.",
  "Merchant verification, checkout-link configuration and settlement proof are still pending.",
  "Auto-renewal charging is not proven; renewals are handled as new payment links until it is.",
  "Merchant outbound webhooks from Airexpay are planned, not released — activation relies on verified settlement checks until they ship.",
  "Crypto payment is not offered to Replay customers through this rail.",
  "Refund fee treatment is not final, so no full-fee refund promise is made for this rail.",
] as const;

function Page() {
  return (
    <PublicPage wide>
      <section className="py-14 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
          Pillar use case · Replay × Airexpay · Early access
        </p>
        <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-[2.5rem] sm:leading-[1.1]">
          Email that proves delivery. Billing that proves payment.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Replay sends your product email from your domain, with proof it arrived. Airexpay bills
          Replay's plans through hosted payment links, activating only on verified payment. Two
          products, one ecosystem — in controlled early access, with every pending step named.
        </p>
        <div className="glass-card mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl border px-6 py-5">
          <span className="flex items-center gap-2.5">
            <img src="/logo-icon.svg" alt="" aria-hidden="true" width={64} height={64} className="h-10 w-10 object-contain" />
            <img src="/logo-wordmark-black.svg" alt="Replay" width={856} height={176} className="h-8 w-auto" />
          </span>
          <span aria-hidden="true" className="text-xl font-light text-muted-foreground">
            ×
          </span>
          <a
            href="https://airexpay.com"
            aria-label="Airexpay"
            className="rounded-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <img
              src="https://airexpay.com/airexpay-logo-navy.png"
              alt="Airexpay"
              width={1400}
              height={211}
              className="h-8 w-auto sm:h-9"
            />
          </a>
          <span className="text-sm text-muted-foreground">
            Email partner × billing partner — each brand stands alone.
          </span>
        </div>
      </section>

      <section aria-label="Disclosure" className="pb-10">
        <div className="glass-card flex gap-4 rounded-3xl border p-6">
          <ShieldCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Disclosure.</strong> Replay and{" "}
            <a
              href="https://airexpay.com"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Airexpay
            </a>{" "}
            are both MarketSync Global products. This is an ecosystem use case in controlled early
            access, not an independent endorsement and not proof of external paying customers.
            Where a step is pending, this page says so.
          </p>
        </div>
      </section>

      <section aria-label="The problem" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">The problem</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
          Replay sells email plans — Launch $9, Starter $19, Growth $49, plus pay-as-you-go credit
          packs. Building card checkout, settlement, refunds and dispute handling from scratch
          would take weeks away from the email product, and getting any of it wrong puts customer
          money at risk. The alternative is a billing rail that hosts the payment page and proves
          settlement before Replay activates anything.
        </p>
      </section>

      <section aria-label="How it works" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2">
          {HOW.map((step, i) => (
            <li key={step.title} className="feature-card glass-card rounded-3xl border p-7">
              <p className="font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
                Step {i + 1}
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Proof status" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Proof status, honestly</h2>
        <div className="glass-card mt-6 overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[32rem] text-left">
            <thead>
              <tr className="border-b">
                <th scope="col" className="px-6 py-4 font-semibold">
                  Step
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  State today
                </th>
              </tr>
            </thead>
            <tbody>
              {STATUS.map((row) => (
                <tr key={row.step} className="border-b last:border-0">
                  <th scope="row" className="px-6 py-4 font-normal text-muted-foreground">
                    {row.step}
                  </th>
                  <td className="px-6 py-4 font-semibold">{row.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          This table is updated only when a step is proven with a real artefact — a settled test
          payment, an activation record, a settlement landing. Until then, existing billing rails
          in the dashboard remain the way to pay.
        </p>
      </section>

      <section
        aria-label="What this proves and its limits"
        className="grid gap-5 pb-14 md:grid-cols-2"
      >
        <article className="glass-card rounded-3xl border p-7">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Check aria-hidden="true" className="size-6 text-primary" /> What is proven
          </h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            {PROVES.map((item) => (
              <li key={item} className="flex gap-2">
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </article>
        <article className="glass-card rounded-3xl border p-7">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <AlertTriangle aria-hidden="true" className="size-6 text-primary" /> Limits today
          </h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            {LIMITS.map((item) => (
              <li key={item} className="flex gap-2">
                <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section aria-label="Partner" className="pb-14">
        <div className="glass-card rounded-3xl border p-7">
          <h2 className="text-2xl font-semibold tracking-tight">The billing partner</h2>
          <a
            href="https://airexpay.com"
            aria-label="Airexpay"
            className="mt-5 inline-block rounded-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <img
              src="https://airexpay.com/airexpay-logo-navy.png"
              alt="Airexpay"
              width={1400}
              height={211}
              loading="lazy"
              className="h-9 w-auto"
            />
          </a>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
            <a
              href="https://airexpay.com"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Airexpay
            </a>{" "}
            is Replay's billing rail in early access: hosted payment links, a read-first API, and
            settlement-gated activation. Airexpay's own transactional email domain is verified in
            Replay, so the two products already use each other — each under its own brand, with no
            co-branding inside customer email. Read the reciprocal{" "}
            <a
              href="https://airexpay.com/case-studies/replay-email"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Airexpay case study
            </a>{" "}
            for Airexpay's side of this integration, with the same early-access limits.
          </p>
        </div>
      </section>

      <section aria-label="Next step" className="pb-4">
        <div className="glass-cta bg-gradient-corporate rounded-3xl p-8 text-primary-foreground sm:p-10">
          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            Start with the email, pay when it proves itself
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed opacity-90">
            Free trial, 200 recipients, no card. Paid plans activate after verified payment in
            Billing; the Airexpay rail joins the live options only after its proof gate passes.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/early-access">
                Start free trial <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/pricing">See pricing</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/use-cases">More use cases</Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </PublicPage>
  );
}
