import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d =
  "How Replay.email handles API keys, webhook signatures, domain verification and account access.";
export const Route = createFileRoute("/security")({
  head: () => seo("/security", "Security — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Security" title="Security" lead={d} />
      <div className="grid gap-5 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          API keys are shown once at creation and stored only as hashes; the dashboard never reads a
          key back.
        </p>
        <p>
          Webhook deliveries carry a timestamp and an HMAC-SHA256 signature so receivers can verify
          authenticity and reject replays.
        </p>
        <p>A domain must prove ownership with a TXT record before it can be used as a sender.</p>
        <p>
          Dashboard writes that mint secrets or set trusted state run server-side behind
          authenticated checks. Report security concerns through early-access channels; a public
          disclosure policy is planned.
        </p>
        <p className="text-sm">
          Last updated 2026-12-10. This page describes the early-access build and will be revised
          before general availability.
        </p>
      </div>
    </PublicPage>
  );
}
