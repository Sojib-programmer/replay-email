import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d = "What data Replay.email stores in the early-access build and why.";
export const Route = createFileRoute("/privacy")({
  head: () => seo("/privacy", "Privacy — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Privacy" title="Privacy" lead={d} />
      <div className="grid gap-5 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Replay stores account details from your sign-in provider, API key hashes, verified
          domains, webhook endpoints, and the emails you submit through the API, including sender,
          recipients, subject and body, so the log and recovery features can work.
        </p>
        <p>
          This early-access build does not sell personal data. Managed-service data processing terms
          will be published before any paid plan launches.
        </p>
        <p>If you self-host Replay, your data stays on infrastructure you control.</p>
        <p className="text-sm">
          Last updated 2026-12-10. This page describes the early-access build and will be revised
          before general availability.
        </p>
      </div>
    </PublicPage>
  );
}
