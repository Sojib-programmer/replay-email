import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d =
  "Replay guides on transactional email APIs, deliverability, SPF/DKIM/DMARC authentication and self-hosted email.";
const GUIDES = [
  {
    to: "/guides/transactional-email-api",
    title: "Transactional email API guide",
    body: "Send OTP, receipt and alert email from your own verified domain, with delivery proof.",
  },
  {
    to: "/guides/email-deliverability",
    title: "Email deliverability guide",
    body: "What Delivered really means, and the checks that keep wanted mail out of spam.",
  },
  {
    to: "/guides/email-authentication",
    title: "SPF, DKIM and DMARC guide",
    body: "Set up and align SPF, DKIM and DMARC so receivers trust your mail.",
  },
  {
    to: "/guides/self-hosted-email",
    title: "Self-hosted email guide",
    body: "Own your email infrastructure: the open-source Replay pack and honest limits.",
  },
] as const;

export const Route = createFileRoute("/guides/")({
  head: () => seo("/guides", "Email guides — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Guides" title="Email guides you can act on" lead={d} />
      <div className="grid gap-6 pb-4 sm:grid-cols-2">
        {GUIDES.map((g) => (
          <article
            key={g.to}
            className="rounded-2xl border bg-card p-6 shadow-[0_1px_2px_rgba(16,27,56,0.05),0_18px_40px_-30px_rgba(16,27,56,0.45)]"
          >
            <h2 className="text-[1.35rem] leading-snug font-semibold tracking-[-0.02em]">
              <Link to={g.to} className="hover:text-primary">
                {g.title}
              </Link>
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{g.body}</p>
            <Link
              to={g.to}
              className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary"
            >
              Read guide <ArrowRight className="size-4" />
            </Link>
          </article>
        ))}
      </div>
      <CtaBand />
    </PublicPage>
  );
}
