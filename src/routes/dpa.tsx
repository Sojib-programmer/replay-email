import { Link, createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d =
  "Replay data processing addendum: roles, processing, subprocessors and how to get a signed DPA.";
export const Route = createFileRoute("/dpa")({
  head: () => seo("/dpa", "DPA — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Legal" title="Data Processing Addendum" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Roles</h2>
          <p className="mt-2">
            For email you send through managed Replay, you are the controller of recipient data and
            message content; MarketSync Global (Replay) is your processor, acting only on your
            API/dashboard instructions. For account and billing data we are controller — see the{" "}
            <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
              privacy policy
            </Link>
            . Self-hosted deployments: you operate the stack and we process nothing.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Processing</h2>
          <p className="mt-2">
            We process sender/recipient addresses, subject, body, delivery status and
            bounce/complaint events to deliver mail, maintain the email log, apply suppressions,
            sign webhooks and prevent abuse. Mailbox messages and drafts you create, and paid
            forwarding alias/destination records, are processed to provide those features;
            inbound receiving is live for enabled domains; incoming mail for those domains is stored in the mailbox. Managed sending is processed via Amazon SES in
            eu-north-1 (EU). We do not sell personal data or use message content for advertising.
            Payment providers (Whop, Contra or EPS, as shown in Billing) process payment data
            under their own terms; no card is charged on Replay itself.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Subprocessors</h2>
          <p className="mt-2">
            Current subprocessors are listed on the{" "}
            <Link to="/subprocessors" className="text-primary underline-offset-4 hover:underline">
              subprocessors page
            </Link>
            . We will update that page before adding a subprocessor that materially changes
            processing.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Security and incidents</h2>
          <p className="mt-2">
            API keys are stored hashed, webhooks are HMAC-signed, dashboard secret-minting is
            server-checked, and sending requires a verified domain. See the{" "}
            <Link to="/security" className="text-primary underline-offset-4 hover:underline">
              security page
            </Link>
            . We will notify affected customers without undue delay after confirming a personal-data
            breach affecting their data.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Retention and deletion</h2>
          <p className="mt-2">
            See{" "}
            <Link to="/data-retention" className="text-primary underline-offset-4 hover:underline">
              data retention
            </Link>
            . On account closure or your written request we delete account and email-log data,
            except records we must keep for security, abuse prevention or law.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Getting a signed DPA</h2>
          <p className="mt-2">
            There is no self-serve DPA signing yet. Contact us via the{" "}
            <Link to="/contact" className="text-primary underline-offset-4 hover:underline">
              contact page
            </Link>{" "}
            naming your Replay account email; we arrange a signed DPA (including SCCs where
            required) in writing before production processing. This page summarises our processing;
            it is not itself a signed contract.
          </p>
        </section>
        <p className="text-sm">Last updated 2026-12-11. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
