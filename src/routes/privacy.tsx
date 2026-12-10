import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "What data Replay.email collects, why, retention, processors and your rights.";
export const Route = createFileRoute("/privacy")({
  head: () => seo("/privacy", "Privacy Policy — Replay.email", d),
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
          <h2 className="text-lg font-semibold text-foreground">Processors</h2>
          <p className="mt-2">
            Sign-in, hosting and database providers process data on our behalf. Self-hosted
            deployments keep data on infrastructure you control. We do not sell personal data.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Retention</h2>
          <p className="mt-2">
            Account and email-log data is retained while your account is active or as needed for
            security, abuse prevention and legal obligations; you may request deletion.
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
        <p className="text-sm">
          Last updated 2026-12-10. Replay.email is a MarketSync Global product.
        </p>
      </div>
    </PublicPage>
  );
}
