import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { ORGANIZATION, jsonLd, seo } from "@/lib/seo";

const d =
  "Contact Replay (replay.email), a MarketSync Global product: product questions, security reports and policy inquiries.";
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
        email: "hello@replay.email",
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
          . Email{" "}
          <a
            href="mailto:hello@replay.email"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            hello@replay.email
          </a>{" "}
          for product, partnership and account questions.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Security reports</h2>
        <p>
          Report vulnerabilities privately to{" "}
          <a
            href="mailto:hello@replay.email"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            hello@replay.email
          </a>{" "}
          with steps to reproduce and affected URLs. See our{" "}
          <Link to="/security" className="text-primary underline-offset-4 hover:underline">
            security page
          </Link>{" "}
          and <span className="font-mono text-sm">/.well-known/security.txt</span> for the
          disclosure route. Please do not include secrets or other users' data in reports.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Privacy and policy</h2>
        <p>
          For data access, correction or deletion requests, email{" "}
          <a
            href="mailto:hello@replay.email"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            hello@replay.email
          </a>{" "}
          and reference your Replay account email. Our{" "}
          <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
            privacy policy
          </Link>{" "}
          explains what we collect and why.
        </p>
        <h2 className="text-xl font-semibold text-foreground">Buying a managed plan</h2>
        <p>
          Start the free trial (200 recipients, no card), upgrade in Billing via Whop, Contra or EPS, or
          email{" "}
          <a
            href="mailto:hello@replay.email"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            hello@replay.email
          </a>{" "}
          naming your Replay account email and the plan (Starter $19, Growth $49, or Business) — we
          confirm price, taxes and activation in writing before any payment. The trial cap applies
          until a paid plan is active.
        </p>
        <h2 className="text-xl font-semibold text-foreground">DPA and legal</h2>
        <p>
          See our{" "}
          <Link to="/dpa" className="text-primary underline-offset-4 hover:underline">
            DPA
          </Link>
          ,{" "}
          <Link to="/subprocessors" className="text-primary underline-offset-4 hover:underline">
            subprocessors
          </Link>{" "}
          and{" "}
          <Link to="/data-retention" className="text-primary underline-offset-4 hover:underline">
            data retention
          </Link>{" "}
          pages. A signed DPA is arranged via{" "}
          <a
            href="mailto:hello@replay.email"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            hello@replay.email
          </a>
          ; there is no self-serve DPA signing yet.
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
