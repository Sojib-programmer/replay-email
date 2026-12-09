import { createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { FAQS } from "@/lib/site-content";

const d =
  "Answers about Replay.email availability, self-hosting, SMTP, open-source plans and pricing.";
export const Route = createFileRoute("/faq")({
  head: () => seo("/faq", "FAQ — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" lead={d} />
      <div className="divide-y rounded-xl border bg-card">
        {FAQS.map((f) => (
          <details key={f.q} className="px-5 py-4">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
      <CtaBand />
    </PublicPage>
  );
}
