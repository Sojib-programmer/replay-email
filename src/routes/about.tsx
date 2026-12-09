import { createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d =
  "About Replay.email: developer-first, self-hosted transactional email infrastructure under development.";
export const Route = createFileRoute("/about")({
  head: () => seo("/about", "About — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="About" title="Email infrastructure you own" lead={d} />
      <div className="grid gap-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Replay.email is being built as a developer-first alternative to hosted transactional email
          APIs. The goal is simple: organizations should be able to operate their own sending stack
          through an HTTP API, observability and message recovery, instead of renting every part of
          it.
        </p>
        <p>
          The current early-access build implements the HTTP API, API keys, verified domains, signed
          webhooks and an email log. SMTP, templates, suppressions, team features, managed plans and
          the public open-source release are planned and labelled as such.
        </p>
        <p>Your email. Your infrastructure. Your control.</p>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
