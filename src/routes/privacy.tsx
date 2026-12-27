import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "What data Replay collects, why, retention, processors and your rights.";
export const Route = createFileRoute("/privacy")({
  head: () => seo("/privacy", "Privacy Policy — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Privacy Policy" title="Privacy Policy" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Data we collect</h2>
          <p className="mt-2">
            Account details from your sign-in provider, API key hashes, verified domains, webhook
            endpoints, and emails you submit (sender, recipients, subject, body, status) for the log
            and recovery features.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Why</h2>
          <p className="mt-2">
            To operate the API and dashboard, authenticate requests, deliver and log mail, sign
            webhooks, prevent abuse, and support you.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Connected AI apps (MCP)</h2>
          <p className="mt-2">
            If you connect an AI app such as ChatGPT through Replay&apos;s MCP server, it receives
            only the permissions you approve on the consent screen. Depending on those permissions
            it can send email you ask it to send (sender, recipients, subject and body), and read
            your sent-email log (sender, recipients, subject, status and time), your sending
            domains and verification status, and your suppression list. It cannot see your API
            keys, change billing, or verify domains. Every email sent through Replay carries a
            small &quot;Powered by Replay&quot; footer. Disconnect the app to revoke access; data
            already shown to that app is then governed by that provider&apos;s privacy policy. We
            do not sell personal data.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Processors</h2>
          <p className="mt-2">
            Managed sending uses Amazon SES (eu-north-1); hosting, database and sign-in providers
            are listed on our subprocessors page. Self-hosted deployments keep data on
            infrastructure you control. We do not sell personal data.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Retention</h2>
          <p className="mt-2">
            Account and email-log data (including message bodies) is retained while your account is
            active — there is no automatic deletion schedule yet. See the data retention page; you
            may request deletion.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Your rights</h2>
          <p className="mt-2">
            Request access, correction, export or deletion of your personal data through the contact
            channels on this site.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Cookies</h2>
          <p className="mt-2">
            See the Cookie Policy. Essential cookies support sign-in and security.
          </p>
        </section>
        <p className="text-sm">Last updated 2026-12-28. Replay is a MarketSync Global product.</p>
      </div>
    </PublicPage>
  );
}
