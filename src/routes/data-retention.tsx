import { Link, createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d =
  "How long Replay keeps account, email-log, suppression and webhook data — honestly stated.";
export const Route = createFileRoute("/data-retention")({
  head: () => seo("/data-retention", "Data Retention — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Legal" title="Data Retention" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Email log and bodies</h2>
          <p className="mt-2">
            Each accepted email is stored with sender, recipients, subject, body and status so you
            can inspect outcomes. Today this is retained while your account is active; there is no
            automatic deletion or body-expiry schedule yet — configurable retention is on the
            roadmap. Guidance: bodies can contain password-reset links, verification codes,
            invoices and personal data, so prefer short-lived links, never send passwords or
            long-lived secrets by email, and request deletion when a log record is no longer
            needed.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">
            Account, keys, domains, webhooks
          </h2>
          <p className="mt-2">
            Retained while your account is active. API keys are stored only as hashes; deleting a
            key removes its hash. Webhook delivery status is kept with the endpoint record.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Mailbox and forwarding</h2>
          <p className="mt-2">
            Mailbox messages and drafts you create in Replay are retained while your account is
            active, on the same basis as the email log above; there is no automatic expiry
            schedule yet. Inbound receiving is live for enabled domains, so incoming mail for
            those domains is stored in the mailbox on the same basis. Paid forwarding aliases
            are managed setup to a verified Gmail inbox —
            aliases, not mailboxes — and the alias and destination records are retained while
            the alias is active.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Suppressions</h2>
          <p className="mt-2">
            Suppressed addresses (permanent bounce, complaint, manual) are retained until you remove
            them, because deleting them would re-enable sending to addresses that must not be
            mailed.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Deletion</h2>
          <p className="mt-2">
            Request export or deletion via the{" "}
            <Link to="/contact" className="text-primary underline-offset-4 hover:underline">
              contact page
            </Link>{" "}
            referencing your account email. On account closure or written request we delete account
            and email-log data, except records required for security, abuse prevention or law.
            We do not publish a fixed deletion timeline yet; we confirm completion in writing.
            Backups, where they exist with our providers, expire on provider cycles.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Self-hosting (roadmap)</h2>
          <p className="mt-2">Retention is whatever you configure on your own infrastructure.</p>
        </section>
        <p className="text-sm">Last updated 2026-12-11. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
