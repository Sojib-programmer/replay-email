import { createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { BrandText } from "@/components/logo";

const d = "Replay changelog: product updates, improvements and releases.";
export const Route = createFileRoute("/changelog")({
  head: () => seo("/changelog", "Changelog — Replay", d),
  component: Page,
});
const ENTRIES = [
  {
    date: "2026-12-10",
    title: "Replay launched",
    body: "Replay launched on 10 December 2026: the managed transactional email API (open-source AGPL repo public; Docker self-host pack on the roadmap), by MarketSync Global.",
  },
  {
    date: "2026-12-10",
    title: "Public site and dashboard expansion",
    body: "New light design system, full public pages, pricing and roadmap, dashboard overview, templates, suppressions, team and billing.",
  },
  {
    date: "2026-12-10",
    title: "Postal delivery client",
    body: "Replay includes a Postal client for a configured Postal server (no hosted Postal server; managed SES is the live engine) and record sent or failed status with provider IDs. ",
  },
  {
    date: "2026-12-09",
    title: "Dashboard, domains and webhooks",
    body: "Authenticated dashboard with API keys, verified domains, signed webhooks, email log, settings, and Google and Microsoft sign-in.",
  },
  {
    date: "2026-12-09",
    title: "HTTP API launched",
    body: "POST and GET email endpoints with API-key-hash authentication and a verified-domain sender rule.",
  },
] as const;
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Changelog" title="What has shipped" lead={d} />
      <ol className="grid gap-4">
        {ENTRIES.map((e) => (
          <li key={e.title} className="rounded-xl border bg-card p-6">
            <p className="font-mono text-xs text-muted-foreground">{e.date}</p>
            <h2 className="mt-1 font-semibold"><BrandText text={e.title} /></h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{e.body}</p>
          </li>
        ))}
      </ol>
      <CtaBand />
    </PublicPage>
  );
}
