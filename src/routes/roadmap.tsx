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
    ],
  },
  {
    title: "Shipping",
    live: false,
    items: [
      "Postal delivery connection",
      "Self-hosting install pack",
      "Dashboard overview and activity views",
    ],
  },
  {
    title: "Next",
    live: false,
    items: [
      "Public open-source release",
      "SMTP submission",
      "Templates",
      "Suppressions",
      "Team members and roles",
      "Managed plans and billing",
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
