import { Link, createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Reveal } from "@/components/reveal";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { FAQS, PLANS } from "@/lib/site-content";

const d =
  "Try Replay with 200 emails over 30 days, no card required. Monthly plans start at $9 for 10,000 emails; yearly packs from $90/year (2 months free). No surprise overage charges.";
export const Route = createFileRoute("/pricing")({
  head: () => seo("/pricing", "Pricing — Replay", d),
  component: Page,
});

const YEARLY = [
  { name: "Launch yearly", price: "$90", quota: "10,000 emails/month", plan: "launch" as const },
  { name: "Starter yearly", price: "$190", quota: "50,000 emails/month", plan: "starter" as const },
  { name: "Growth yearly", price: "$490", quota: "200,000 emails/month", plan: "growth" as const },
] as const;

const PAYMENT_OPTIONS = [
  { name: "Card (USD)", body: "International card, monthly or yearly period. Any renewal terms shown before you pay." },
  { name: "Invoice (USD)", body: "Request an invoice in Billing. Exact total up front; renew manually each period." },
  { name: "Local payment (BDT)", body: "Bangladesh card, bKash or Nagad. Renew manually — never charged automatically." },
] as const;

const COMPARE: [string, string, string, string, string][] = [
  ["Monthly emails included", "200 total (trial)", "10,000", "50,000", "200,000"],
  ["Yearly pack (2 months free)", "—", "$90/year", "$190/year", "$490/year"],
  ["Over quota", "Trial cap", "Hard cap — no surprise overage", "Hard cap — no surprise overage", "Hard cap — no surprise overage"],
  ["Free trial", "200 total, no card", "Included", "Included", "Included"],
  ["Verified domains + signed webhooks", "Yes", "Yes", "Yes", "Yes"],
  ["Full message log", "Yes", "Yes", "Yes", "Yes"],
  ["MCP for AI agents", "Yes", "Yes", "Yes", "Yes"],
  ["Send rate limit", "30/minute", "120/minute", "300/minute", "600/minute"],
  ["Mailboxes (receiving: managed pilot)", "1", "2", "3", "10"],
  ["“Powered by Replay” footer on sent email", "Yes", "Yes", "Yes", "Yes"],
  ["Forwarding aliases (concierge pilot)", "—", "2 (paid)", "5 (paid)", "25 (paid)"],
  ["Self-hosting", "AGPL repo public; Docker beta", "Beta (free)", "Beta (free)", "Beta (free)"],
];

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Pricing" title="Simple pricing. No surprise bills." lead="Start free — 200 emails, no card. Then $9 for 10,000/month, with a hard cap that pauses sending instead of billing overage." />
      <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p, i) => (
          <Reveal
            as="article"
            delay={i * 80}
            key={p.name}
            className={
              i === 2
                ? "gradient-border premium-card relative flex flex-col rounded-2xl bg-card p-6 shadow-[0_24px_50px_-30px_rgba(99,91,255,0.6)] lg:-my-3 lg:py-9"
                : "premium-card flex flex-col rounded-2xl border bg-card p-6 shadow-[0_1px_2px_rgba(16,27,56,0.05),0_18px_40px_-30px_rgba(16,27,56,0.45)]"
            }
          >
            {i === 2 ? (
              <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-md">
                For growing teams
              </span>
            ) : null}
            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{p.name}</h2>
            <p className="mt-3 text-[2.25rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">
              {p.price}
              <span className="ml-1 text-sm font-normal tracking-normal text-muted-foreground">{p.period}</span>
            </p>
            <ul className="mt-6 grid flex-1 content-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
              {p.points.map((point) => (
                <li key={point} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            <Button asChild variant={i === 2 ? "default" : "outline"} size="lg" className="mt-7 w-full">
              <Link to="/auth" search={{ mode: "signup", ...("plan" in p ? { plan: p.plan } : {}) }}>
                {p.cta}
              </Link>
            </Button>
          </Reveal>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        200 free · no card · verified domain · hard cap, no overage · small “Powered by
        Replay” footer on every plan.
      </p>

      <Reveal as="section" aria-label="Yearly packs" className="py-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Yearly pack</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Pay yearly. Get 2 months free.</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          One payment covers 365 days at the same monthly quota, resetting each calendar
          month with the same hard cap. Start free, then choose the yearly pack in Billing —
          exact total, tax and fees included, shown before you pay. Invoice and local
          payment never auto-renew.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {YEARLY.map((y, i) => (
            <Reveal key={y.name} as="article" delay={i * 70} className="premium-card flex flex-col rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
              <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{y.name}</h3>
              <p className="mt-3 text-[2.25rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">
                {y.price}
                <span className="ml-1 text-sm font-normal tracking-normal text-muted-foreground">/year</span>
              </p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                {y.quota} for 12 months · 2 months free vs monthly · hard cap, no overage.
              </p>
              <Button asChild variant="outline" size="lg" className="mt-6 w-full">
                <Link to="/auth" search={{ mode: "signup", plan: y.plan }}>
                  Start free, then go yearly
                </Link>
              </Button>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" aria-label="Compare plans" className="py-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Compare</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Every plan, side by side</h2>
        <div className="mt-8 overflow-x-auto rounded-2xl border bg-card shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th scope="col" className="p-4 font-semibold"> </th>
                <th scope="col" className="p-4 font-semibold">Free trial $0</th>
                <th scope="col" className="p-4 font-semibold">Launch $9</th>
                <th scope="col" className="p-4 font-semibold text-primary">Starter $19</th>
                <th scope="col" className="p-4 font-semibold">Growth $49</th>
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              {COMPARE.map((row) => (
                <tr key={row[0]} className="border-b last:border-0">
                  <th scope="row" className="p-4 font-medium text-foreground">{row[0]}</th>
                  <td className="p-4">{row[1]}</td>
                  <td className="p-4">{row[2]}</td>
                  <td className="p-4">{row[3]}</td>
                  <td className="p-4">{row[4]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      <Reveal as="section" aria-label="Pay as you go" className="border-t border-border/60 py-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Pay as you go</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Need more? Top up, don’t upgrade.</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          $5 for 5,000 or $10 for 15,000 credits, one-time, valid 12 months. Used only after
          your monthly quota; sending still hard-caps — never a surprise bill. Exact total
          shown in Billing before you pay.
        </p>
      </Reveal>
      <Reveal as="section" aria-label="Payment" className="border-t border-border/60 py-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Payment</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Pay your way</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          Exact total — tax and fees included — shown in Billing before you pay. Your plan
          starts once payment is confirmed, for the period you chose: 30 days monthly or
          365 days yearly.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PAYMENT_OPTIONS.map((r, i) => (
            <Reveal key={r.name} as="article" delay={i * 70} className="premium-card rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
              <h3 className="text-lg font-semibold tracking-tight">{r.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" aria-label="Pricing questions" className="border-t border-border/60 py-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">FAQ</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Questions, answered</h2>
        <div className="mt-8 divide-y rounded-2xl border bg-card">
          {FAQS.filter((f) => /trial|managed plan|yearly|pay|self-hosting available|cancel/i.test(f.q)).map((f) => (
            <details key={f.q} className="group px-6 py-5">
              <summary className="cursor-pointer font-medium">{f.q}</summary>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          Honest limits: AGPL source is public, Docker self-host pack is beta in the repo — no
          self-hosted plan today. Forwarding is a paid concierge pilot we set up with you
          (aliases, not mailboxes; reserved names like support@ unavailable in phase 1).
        </p>
      </Reveal>
      <CtaBand />
    </PublicPage>
  );
}
