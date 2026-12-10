import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { ORGANIZATION, jsonLd, seo } from "@/lib/seo";

const d =
  "Contact Replay (replay.email), a MarketSync Global product: product questions, security reports and policy enquiries.";
export const Route = createFileRoute("/contact")({
  head: () => ({
    ...seo("/contact", "Contact — Replay", d),
    scripts: [
      jsonLd({
        "@context": "https://schema.org",
        "@type": "ContactPage",
        name: "Contact Replay",
        url: "https://replay.email/contact",
        about: ORGANIZATION,
      }),
    ],
  }),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Contact" title="Contact Replay" lead={d} />
      <div className="grid gap-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Replay (replay.email) is operated by{" "}
          <a
            href="https://marketsyncglobal.com"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            MarketSync Global
          </a>
          . Reach the team through MarketSync Global for product, partnership and account questions.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Security reports</h2>
        <p>
          Report vulnerabilities privately via MarketSync Global with steps to reproduce and
          affected URLs. See our{" "}
          <Link to="/security" className="text-primary underline-offset-4 hover:underline">
            security page
          </Link>{" "}
          and <span className="font-mono text-sm">/.well-known/security.txt</span> for the
          disclosure route. Please do not include secrets or other users' data in reports.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Privacy and policy</h2>
        <p>
          For data access, correction or deletion requests, contact MarketSync Global and reference
          your Replay account email. Our{" "}
          <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
            privacy policy
          </Link>{" "}
          explains what we collect and why.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Product help</h2>
        <p>
          Start with the{" "}
          <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
            documentation
          </Link>{" "}
          and{" "}
          <Link to="/faq" className="text-primary underline-offset-4 hover:underline">
            FAQ
          </Link>
          ; signed-in users can manage keys, domains and webhooks from the dashboard.
        </p>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
