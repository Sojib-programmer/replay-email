import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "Terms for the Replay managed transactional email API. The AGPL source repo is public; the Docker self-host pack is beta in the repo.";
export const Route = createFileRoute("/terms")({
  head: () => seo("/terms", "Terms of Service — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Terms of Service" title="Terms of Service" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">1. Service</h2>
          <p className="mt-2">
            Replay provides a transactional email API, dashboard, verified domains, API keys,
            webhooks and email log, available as managed plans today; the AGPL source repo is public; the Docker self-host pack is beta in the repo.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">2. Accounts</h2>
          <p className="mt-2">
            You are responsible for your account, sign-in provider and all activity under it. Keep
            credentials secure and notify us of unauthorised use.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">3. Acceptable use and anti-spam</h2>
          <p className="mt-2">
            Send only mail recipients have consented to or that is transactional for your product.
            No spam, purchased lists, phishing, malware or deceptive headers. See the Acceptable Use
            Policy.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">4. API keys</h2>
          <p className="mt-2">
            Keys are shown once and stored as hashes. You are responsible for keys you create;
            revoke compromised keys immediately.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">5. Sending rules</h2>
          <p className="mt-2">
            Send only from verified domains. Maintain valid SPF, DKIM and DMARC, honor unsubscribes
            and suppressions, and comply with anti-spam and privacy law in your jurisdiction.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">6. Suspension</h2>
          <p className="mt-2">
            We may suspend sending or accounts that violate these terms, harm deliverability, or
            create security or legal risk.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">7. Liability</h2>
          <p className="mt-2">
            Replay is provided without inbox-placement guarantees. To the extent permitted by law,
            liability is limited to fees paid for the service in the prior three months.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">8. Governing terms</h2>
          <p className="mt-2">
            These terms are governed by the laws applicable to MarketSync Global. Updates are posted
            on this page with a new date.
          </p>
        </section>
        <p className="text-sm">Last updated 2026-12-10. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
