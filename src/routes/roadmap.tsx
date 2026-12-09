import { createFileRoute } from "@tanstack/react-router";
import { CtaBand, LiveBadge, PageHero, PlannedBadge, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d =
  "Replay.email public roadmap: implemented foundations and planned SMTP, templates, suppressions, team features and open-source release.";
export const Route = createFileRoute("/roadmap")({
  head: () => seo("/roadmap", "Roadmap — Replay.email", d),
  component: Page,
});
const COLUMNS = [
  {
    title: "Implemented",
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
    title: "In progress",
    live: false,
    items: [
      "Postal delivery connection",
      "Self-hosting install pack",
      "Dashboard overview and activity views",
    ],
  },
  {
    title: "Planned",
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
              {col.live ? <LiveBadge /> : <PlannedBadge />}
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
        Roadmap items are intentions, not delivery dates or guarantees.
      </p>
      <CtaBand />
    </PublicPage>
  );
}
