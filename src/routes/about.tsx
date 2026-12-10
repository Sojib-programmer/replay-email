import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { ORGANIZATION, jsonLd, seo } from "@/lib/seo";

const d =
  "About Replay (replay.email): developer-first, self-hosted transactional email infrastructure. A MarketSync Global product.";
export const Route = createFileRoute("/about")({
  head: () => ({
    ...seo("/about", "About — Replay", d),
    scripts: [jsonLd({ "@context": "https://schema.org", ...ORGANIZATION })],
  }),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="About" title="Email infrastructure you own" lead={d} />
      <div className="grid gap-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          <strong className="text-foreground">Replay</strong> (replay.email) is a developer-first
          alternative to hosted transactional email APIs. The goal is simple: organizations should
          be able to operate their own sending stack through an HTTP API, observability and message
          recovery, instead of renting every part of it.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Who operates Replay</h2>
        <p>
          Replay is a product of{" "}
          <a
            href="https://marketsyncglobal.com"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            MarketSync Global
          </a>
          , the company behind this site and its documentation. Product, security and policy pages
          on replay.email describe the service as it operates today; planned capabilities are
          labelled where they appear in the roadmap.
        </p>
        <h2 className="text-xl font-semibold text-foreground">What Replay does</h2>
        <p>
          The platform provides an HTTP API, API keys, verified domains, signed webhooks and an
          email log, with SMTP submission, templates, suppressions and team features completing the
          sending stack. Self-hosting keeps your sending IP, message data and infrastructure under
          your control.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Trust and policies</h2>
        <p>
          Read our{" "}
          <Link to="/security" className="text-primary underline-offset-4 hover:underline">
            security
          </Link>
          ,{" "}
          <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
            privacy
          </Link>
          ,{" "}
          <Link to="/terms" className="text-primary underline-offset-4 hover:underline">
            terms
          </Link>{" "}
          and{" "}
          <Link to="/acceptable-use" className="text-primary underline-offset-4 hover:underline">
            acceptable use
          </Link>{" "}
          pages, or{" "}
          <Link to="/contact" className="text-primary underline-offset-4 hover:underline">
            contact us
          </Link>
          .
        </p>
        <p>Your email. Your infrastructure. Your control.</p>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
