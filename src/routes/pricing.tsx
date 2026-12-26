import { Link, createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { AgentFlow, CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Reveal } from "@/components/reveal";
import { AutomationShowcase } from "@/components/automation-showcase";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { FAQS, PLANS } from "@/lib/site-content";

const d =
  "Try Replay with 200 emails over 30 days, no card required. Monthly plans start at $9 for 10,000 emails, $19 for 50,000, or $49 for 200,000. No surprise overage charges.";
export const Route = createFileRoute("/pricing")({
  head: () => seo("/pricing", "Pricing — Replay", d),
  component: Page,
});

const RAILS = [
  { name: "Whop", body: "International card payment in USD. Launch $9/month, Starter $19/month, Growth $49/month, one 30-day billing period per verified payment; any renewal terms are shown at Whop checkout before you pay." },
  { name: "Contra", body: "International invoice in USD. Contra's fee is shown before you pay; activation is manual after verified payment, with no auto-renew." },
  { name: "EPS", body: "Bangladesh card, bKash and Nagad in BDT from Billing. Manual re-checkout each period — no auto-renew on EPS." },
] as const;

const COMPARE: [string, string, string, string, string][] = [
  ["Monthly emails included", "200 total (trial)", "10,000", "50,000", "200,000"],
  ["Over quota", "Trial cap", "Hard cap at quota + prepaid credits — no surprise overage", "Hard cap at quota + prepaid credits — no surprise overage", "Hard cap at quota + prepaid credits — no surprise overage"],
  ["Free trial", "200 total, no card", "Included", "Included", "Included"],
  ["Verified domains + signed webhooks", "Yes", "Yes", "Yes", "Yes"],
  ["Full message log", "Yes", "Yes", "Yes", "Yes"],
  ["MCP for AI agents", "Yes", "Yes", "Yes", "Yes"],
  ["Send rate limit", "30/minute", "120/minute", "300/minute", "600/minute"],
  ["Mailboxes (outbound + drafts; receiving is a managed pilot)", "1", "2", "3", "10"],
  ["“Powered by Replay” footer on sent email", "Yes", "Yes", "Yes", "Yes"],
  ["Inbound forwarding aliases (concierge pilot — managed setup, not mailboxes, not self-serve)", "—", "2 (paid)", "5 (paid)", "25 (paid)"],
  ["Self-hosting", "AGPL repo public; Docker roadmap", "Roadmap", "Roadmap", "Roadmap"],
];

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Pricing" title="Simple pricing. Clear limits." lead={d} />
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
        Free trial: 200 emails total, no card, verified domain required. One trial per workspace and domain.
        Every email sent through Replay carries a small “Powered by Replay” footer, on every plan.
      </p>

      <Reveal as="section" aria-label="Compare plans" className="py-14 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Compare</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Plans side by side</h2>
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

      <Reveal as="section" aria-label="Pay as you go" className="border-t border-border/60 py-14 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Pay as you go</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Credit packs, no subscription</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          $5 for 5,000 credits or $10 for 15,000 credits, one-time. Credits are used only after
          your monthly plan quota, stay valid 12 months, and sending hard-caps at quota + credits
          — no surprise overage bill. Verified domain required; rate limits and suppressions apply.
          Payment options and the final total are shown in Billing before you pay; where a
          checkout link is not shown yet, Billing starts an invoice request instead — credits
          activate only after verified payment.
        </p>
      </Reveal>
      <Reveal as="section" aria-label="Payment" className="border-t border-border/60 py-14 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Payment</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Choose how you pay</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          No card is charged on Replay itself. Your plan activates after verified payment, for
          one 30-day billing period; where a checkout link is not shown yet, Billing starts an
          invoice request instead of a checkout. Managed prices exclude taxes; any VAT or sales
          tax is shown before payment.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {RAILS.map((r, i) => (
            <Reveal key={r.name} as="article" delay={i * 70} className="premium-card rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
              <h3 className="text-lg font-semibold tracking-tight">{r.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" aria-label="Pricing questions" className="border-t border-border/60 py-14 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">FAQ</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Pricing questions</h2>
        <div className="mt-8 divide-y rounded-2xl border bg-card">
          {FAQS.filter((f) => /trial|managed plan|pay|self-hosting available|cancel/i.test(f.q)).map((f) => (
            <details key={f.q} className="group px-6 py-5">
              <summary className="cursor-pointer font-medium">{f.q}</summary>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          The AGPL source repo is public; the Docker self-host pack is on the roadmap, so there is no self-hosted plan or
          price today. Inbound forwarding is a paid-only concierge pilot: managed setup by us, not self-serve (not a mailbox or live
          receiving inbox), destination verification required; reserved names such as support@
          and billing@ are not available as forwarding aliases in phase 1.
        </p>
      </Reveal>
      <AutomationShowcase />
      <AgentFlow />
      <CtaBand />
    </PublicPage>
  );
}
