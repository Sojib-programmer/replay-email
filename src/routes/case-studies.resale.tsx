import { createFileRoute } from "@tanstack/react-router";
import { CaseStudyPage } from "@/components/case-study-page";
import { caseBySlug } from "@/lib/case-studies";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const study = caseBySlug("resale")!;

export const Route = createFileRoute("/case-studies/resale")({
  head: () => ({
    ...seo("/case-studies/resale", `${study.name} case study — Replay`, study.description),
    scripts: [
      jsonLd(breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Case studies", path: "/case-studies" },
        { name: study.name, path: "/case-studies/resale" },
      ])),
    ],
  }),
  component: () => <CaseStudyPage study={study} />,
});
