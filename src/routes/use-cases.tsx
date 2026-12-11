import { createFileRoute } from "@tanstack/react-router";

import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { UseCaseDetails } from "@/components/use-cases";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Replay use cases: authentication, SaaS onboarding, e-commerce, invoices, notifications, alerts and marketplace email on infrastructure you own.";
export const Route = createFileRoute("/use-cases")({
  head: () => ({
    ...seo("/use-cases", "Use cases — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <PublicPage wide>
      <PageHero
        eyebrow="Use cases"
        title="What will you send with Replay?"
        lead="Seven common jobs, in plain terms: what the email is, who it is for, and what Replay does — sent from your verified domain with a log and signed webhooks. No delivery guarantee is promised; every message state is visible."
      />
      <UseCaseDetails />
      <CtaBand />
    </PublicPage>
  );
}
