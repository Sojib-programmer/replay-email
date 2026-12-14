import { createFileRoute } from "@tanstack/react-router";
import { CaseStudyPage } from "@/components/case-study-page";
import { caseBySlug } from "@/lib/case-studies";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const study = caseBySlug("cyber")!;

export const Route = createFileRoute("/case-studies/cyber")({
  head: () => ({
    ...seo("/case-studies/cyber", `${study.name} case study — Replay`, study.description),
    scripts: [
      jsonLd(breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Case studies", path: "/case-studies" },
        { name: study.name, path: "/case-studies/cyber" },
      ])),
    ],
  }),
  component: () => <CaseStudyPage study={study} />,
});
