import { createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d =
  "The Replay roadmap: API, SMTP, templates, suppressions, team features and managed sending.";
export const Route = createFileRoute("/roadmap")({
  head: () => seo("/roadmap", "Roadmap — Replay", d),
  component: Page,
});
const COLUMNS = [
  {
    title: "Live",
    live: true,
    items: [
      "HTTP sending API",
      "API keys (hashed at rest)",
      "Verified sending domains",
      "Signed webhooks",
      "Email log and message detail",
      "Google and Microsoft sign-in",
      "Managed sending via Amazon SES (eu-north-1)",
      "Free trial — 200 recipients, no card",
      "Suppressions (bounce/complaint) + pre-send check",
      "Dashboard test send",
      "Idempotency-Key + tiered rate limits (30–600/min by plan)",
      "Self-serve checkout (Whop) + verified-payment activation",
      "Public open-source release (AGPL-3.0)",
      "Mailbox sending, drafts, search and threads",
    ],
  },
  {
    title: "Shipping",
    live: false,
    items: [
      "Automated SES domain setup (DKIM/MAIL FROM per customer domain)",
      "Self-hosting install pack (Postal client exists; no hosted Postal server)",
    ],
  },
  {
    title: "Next",
    live: false,
    items: [
      "SMTP submission",
      "Templates",
      "Team members and roles",
      "Message replay actions",
    ],
  },
] as const;
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Roadmap" title="Where Replay is going" lead={d} />
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => (
          <section key={col.title} className="rounded-xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{col.title}</h2>
            </div>
            <ul className="mt-4 grid gap-2.5 text-sm text-muted-foreground">
              {col.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Replay launched 10 December 2026 — built by MarketSync Global, shipped continuously.
      </p>
      <CtaBand />
    </PublicPage>
  );
}
