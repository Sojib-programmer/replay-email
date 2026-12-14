import { Link, createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { PLANS } from "@/lib/site-content";

const d =
  "Replay pricing: Community Self-hosted $0 on your own infrastructure, Managed Starter $19/month for 50,000 emails/month, Managed Growth $49/month for 200,000 emails/month, overage $0.50 per 1,000. Start a 30-day free trial — 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain.";
export const Route = createFileRoute("/pricing")({
  head: () => seo("/pricing", "Pricing — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Pricing" title="Pay for infrastructure, not permission" lead={d} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p, i) => (
          <article
            key={p.name}
            className={
              i === 1
                ? "gradient-border glass-card flex flex-col rounded-xl p-6"
                : "glass-card flex flex-col rounded-xl border p-6"
            }
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{p.name}</h2>
            </div>
            <p className="mt-3 text-4xl font-semibold">{p.price}</p>
            <p className="text-sm text-muted-foreground">{p.period}</p>
            <ul className="mt-5 grid flex-1 gap-2 text-sm text-muted-foreground">
              {p.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  {point}
                </li>
              ))}
            </ul>
            <Button asChild className="mt-6 w-full">
              <Link
                to="/auth"
                search={{
                  mode: "signup",
                  ...("plan" in p && (p.plan === "starter" || p.plan === "growth")
                    ? { plan: p.plan }
                    : {}),
                }}
              >
                {p.cta}
              </Link>
            </Button>
          </article>
        ))}
      </div>
      <section className="mt-12 grid gap-4 text-[15px] leading-relaxed text-muted-foreground md:grid-cols-2">
        <div className="glass-card rounded-xl border p-6">
          <h2 className="font-semibold text-foreground">Infrastructure costs</h2>
          <p className="mt-2">
            Self-hosted pricing excludes your server, IP address, bandwidth and any SMTP relay.
            Those are billed by your providers, not by Replay.
          </p>
        </div>
        <div className="glass-card rounded-xl border p-6">
          <h2 className="font-semibold text-foreground">Usage and free trial</h2>
          <p className="mt-2">
            Managed Starter includes 50,000 emails/month and Managed Growth includes 200,000
            emails/month; overage is $0.50 per 1,000 emails. Start with a 30-day free trial: 200
            emails total maximum per customer, verified domain required, no card. One trial per
            workspace and domain, with suppression and rate-limit abuse controls.
          </p>
        </div>
        <div className="glass-card rounded-xl border p-6">
          <h2 className="font-semibold text-foreground">Payment and taxes</h2>
          <p className="mt-2">
            There is no self-serve checkout yet, so no card is charged on this site today — the free
            trial needs no card. To buy Starter, Growth or Business, contact us via the contact page
            and we activate the plan manually; do this before reaching the 200-recipient trial cap,
            which applies to every account until a paid plan is active. Managed prices are in USD
            and exclude taxes; VAT or sales tax may apply depending on your country and will be
            shown before any payment is taken.
          </p>
        </div>
        <div className="glass-card rounded-xl border p-6">
          <h2 className="font-semibold text-foreground">Inbound forwarding to Gmail (paid)</h2>
          <p className="mt-2">
            Paid Starter includes 5 forwarding aliases and Growth 25 — hello@, support@, billing@ on
            your domain, delivered to the Gmail inbox you already read, without extra Google
            Workspace seats. Aliases, not mailboxes: no inbox or storage in Replay. Forwarding is
            paid-only (not on the free trial), set up through managed onboarding after your plan is
            activated in writing, and every destination Gmail must click a verification link first.
            No catch-all and no reply-from address in the first phase; sending stays on your
            separate verified sending subdomain, so forwarding never touches sending reputation.
            Extra aliases: +10 for $5/month. Ask via the contact page.
          </p>
        </div>
        <div className="glass-card rounded-xl border p-6">
          <h2 className="font-semibold text-foreground">Connect with your AI agent</h2>
          <p className="mt-2">
            Every plan can use the Replay MCP server (send_email, list_emails, get_email) with the
            same API key and verified-domain rule as the HTTP API. Copy the ready-made prompt on the
            developers page into Claude, Cursor or ChatGPT and let your agent connect, send one
            test, and compare Replay with your current provider before you switch.
          </p>
        </div>
        <div className="glass-card rounded-xl border p-6">
          <h2 className="font-semibold text-foreground">Cancellation</h2>
          <p className="mt-2">
            Cancel anytime. A paid managed plan stays active until the end of the current billing
            period and does not renew after that. Cancelling never deletes your self-hosted
            deployment or your data.
          </p>
        </div>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
