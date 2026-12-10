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
        title="Email your product depends on"
        lead="From sign-in codes to shipping receipts: the transactional messages your users actually wait for, sent from your own stack with a log and signed webhooks behind every one."
      />
      <UseCaseDetails />
      <CtaBand />
    </PublicPage>
  );
}
