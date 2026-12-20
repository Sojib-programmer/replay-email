import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d =
  "Replay security: authentication, API key hashing, webhook signing, domain verification and disclosure.";
export const Route = createFileRoute("/security")({
  head: () => seo("/security", "Security — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Security" title="Security" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Authentication</h2>
          <p className="mt-2">
            Dashboard access uses OAuth sign-in (Google and Microsoft). Server-side checks protect
            writes that mint secrets or set trusted state.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">API keys</h2>
          <p className="mt-2">
            Keys are shown once at creation and stored only as hashes; the dashboard never reads a
            key back. Revoke keys per environment.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Webhook signing</h2>
          <p className="mt-2">
            Deliveries carry a <code>replay-timestamp</code> (Unix seconds) and an HMAC-SHA256{" "}
            <code>replay-signature</code> over <code>timestamp.body</code>. Verify the signature
            with your endpoint secret, reject timestamps more than 5 minutes from your clock, and
            deduplicate on <code>event_id</code> — retries reuse the same event id with a fresh
            timestamp. Webhook retries run up to 7 attempts over about 39 hours; every attempt is
            logged.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Domain verification</h2>
          <p className="mt-2">
            A domain must prove ownership with a TXT record before it can send. SPF, DKIM, DMARC and
            reverse DNS protect your sending identity.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Responsible disclosure</h2>
          <p className="mt-2">
            Report vulnerabilities privately through the contact channels on this site with
            reproduction steps. Do not access other users’ data or disrupt the service while
            testing.
          </p>
        </section>
        <p className="text-sm">Last updated 2026-12-10. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
