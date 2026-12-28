import { Link, createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "Subprocessors that process data for managed Replay: purpose and region for each.";
export const Route = createFileRoute("/subprocessors")({
  head: () => seo("/subprocessors", "Subprocessors — Replay", d),
  component: Page,
});
const ROWS = [
  [
    "Amazon Web Services (SES + SNS)",
    "Managed email delivery; bounce/complaint/delivery events",
    "eu-north-1 (EU)",
  ],
  [
    "Supabase (via Lovable Cloud)",
    "Database, authentication storage, email log",
    "Provider region for the Replay project",
  ],
  ["Lovable", "Application hosting and deployment", "Provider infrastructure"],
  [
    "Google / Microsoft",
    "Optional OAuth sign-in, only if you choose it",
    "Provider infrastructure",
  ],
  ["Cloudflare", "DNS for replay.email and site delivery", "Global network"],
] as const;
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Legal" title="Subprocessors" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-card text-xs">
              <tr>
                <th className="px-4 py-2 font-medium">Subprocessor</th>
                <th className="px-4 py-2 font-medium">Purpose</th>
                <th className="px-4 py-2 font-medium">Region</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r[0]} className="border-b last:border-0">
                  {r.map((c) => (
                    <td key={c} className="px-4 py-2.5">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The AGPL source repo is public; the Docker self-host pack is beta in the repo; self-hosted deployments run on the operator's own infrastructure and do not use
          these today. Postal is the planned self-host engine and is not a managed subprocessor. We
          update this page before adding a subprocessor that materially changes processing; see the{" "}
          <Link to="/dpa" className="text-primary underline-offset-4 hover:underline">
            DPA
          </Link>
          .
        </p>
        <p className="text-sm">Last updated 2026-12-11. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
