import { createFileRoute } from "@tanstack/react-router";
import { PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
const d = "Cookies Replay.email uses for sign-in, security and preferences.";
export const Route = createFileRoute("/cookie-policy")({
  head: () => seo("/cookie-policy", "Cookie Policy — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Cookie Policy" title="Cookie Policy" lead={d} />
      <div className="grid gap-7 pb-20 text-[15px] leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Essential cookies</h2>
          <p className="mt-2">
            Sign-in session and security cookies are required for the dashboard to work.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Preferences</h2>
          <p className="mt-2">
            We may store interface preferences locally. Blocking essential cookies may break
            sign-in.
          </p>
        </section>
        <p className="text-sm">
          Last updated 2026-12-10. Replay.email is a MarketSync Global product.
        </p>
      </div>
    </PublicPage>
  );
}
