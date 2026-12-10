import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d =
  "Rules for sending with Replay.email: consent, anti-spam, prohibited content and enforcement.";
export const Route = createFileRoute("/acceptable-use")({
  head: () => seo("/acceptable-use", "Acceptable Use Policy — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Acceptable Use Policy" title="Acceptable Use Policy" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Consent</h2>
          <p className="mt-2">
            Email only people who consented or who triggered a transactional message. No purchased,
            rented or scraped lists.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Prohibited</h2>
          <p className="mt-2">
            Spam, phishing, malware, deceptive subject lines or headers, impersonation, and mail
            that violates law or recipient-provider policy.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">List hygiene</h2>
          <p className="mt-2">
            Honour unsubscribes, remove hard bounces, suppress complaints, and keep SPF, DKIM and
            DMARC valid.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Enforcement</h2>
          <p className="mt-2">
            Violations may lead to sending limits, suspension or termination to protect
            deliverability and recipients.
          </p>
        </section>
        <p className="text-sm">
          Last updated 2026-12-10. Replay.email is a MarketSync Global product.
        </p>
      </div>
    </PublicPage>
  );
}
