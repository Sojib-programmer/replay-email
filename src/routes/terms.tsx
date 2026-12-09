import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d = "Terms for using the Replay.email early-access build.";
export const Route = createFileRoute("/terms")({
  head: () => seo("/terms", "Terms — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Terms" title="Terms" lead={d} />
      <div className="grid gap-5 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Replay.email is provided in early access, under development, without uptime or delivery
          guarantees. Planned features may change or not ship.
        </p>
        <p>
          You are responsible for the mail you send, the domains you verify, and compliance with
          anti-spam and privacy law in your jurisdiction.
        </p>
        <p>
          Managed plans shown on the pricing page are proposed and not purchasable; no payment is
          taken through this site.
        </p>
        <p className="text-sm">
          Last updated 2026-12-10. This page describes the early-access build and will be revised
          before general availability.
        </p>
      </div>
    </PublicPage>
  );
}
