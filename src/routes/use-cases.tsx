import { createFileRoute, Link } from "@tanstack/react-router";

import { DashboardPanel } from "@/components/dashboard-showcase";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { UseCaseDetails } from "@/components/use-cases";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Replay use-case studies: OTP and authentication, SaaS activation, e-commerce orders, invoices, product notifications, alerts, marketplace messages and paid inbound forwarding to Gmail — pain, solution and honest proof for each.";
export const Route = createFileRoute("/use-cases")({
  head: () => ({
    ...seo("/use-cases", "Use-case studies — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
        ]),
      ),
    ],
  }),
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" }),
  component: Page,
});

function Page() {
  return (
    <PublicPage wide>
      <PageHero
        eyebrow="Use-case studies"
        title="The pain points Replay solves, one job at a time"
        lead="Eight real jobs — OTP, SaaS activation, orders, invoices, notifications, alerts, marketplace messages and forwarding. Each study names the pain moment, how Replay solves it, and the honest proof state. No invented customer results."
      />
      <div className="grid items-center gap-8 pb-10 lg:grid-cols-2"><div><h2 className="text-2xl font-semibold tracking-tight">Every job ends in the same log</h2><p className="mt-3 leading-[1.7] text-muted-foreground">OTP, welcome, receipt or alert — each send lands in Email activity with its exact state, so support answers from proof, not guesses. See the full dashboard tour on the <Link to="/product" className="font-semibold text-primary underline-offset-4 hover:underline">product page</Link>.</p></div><DashboardPanel variant="activity" /></div>
      <section aria-label="How to read the proof labels" className="pb-10">
        <div className="glass-card rounded-3xl border p-6 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">How to read the proof labels.</strong>{" "}
            <strong className="text-foreground">Path proven</strong> means the sending path behind
            that case has a recorded production delivery — the{" "}
            <Link
              to="/case-studies/kyify"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Kyify pilot
            </Link>{" "}
            from a dedicated subdomain, recorded Delivered.{" "}
            <strong className="text-foreground">Mechanism proven</strong> means the API, log,
            webhook and guardrail pieces are live and tested, but that exact job has no volume data
            yet. <strong className="text-foreground">Paid pilot</strong> means managed onboarding
            for paid customers, not a self-serve feature. Every study ends with what is <em>not</em>{" "}
            proven yet.
          </p>
        </div>
      </section>
      <section aria-label="Authentication email use case" className="pb-10">
        <div className="glass-card rounded-3xl border p-6 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Authentication email and OTP.</strong> Send login
            codes, password resets and magic links from your exact verified domain, with an email
            log and signed webhooks your support team can check. Controlled early access, with no
            delivery-time or inbox-placement guarantee.{" "}
            <Link
              to="/use-cases/auth-and-otp"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Read the authentication email use case
            </Link>
            .
          </p>
        </div>
      </section>
      <section aria-label="AI agents use case" className="pb-10">
        <div className="glass-card rounded-3xl border p-6 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Email for AI agents.</strong> Connect ChatGPT,
            Claude or your own agent over MCP with OAuth approval. It sends from your verified
            domain, checks delivery proof and reports back — you keep control of scopes, quota and
            revoke.{" "}
            <Link
              to="/use-cases/ai-agents"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              See how agents use Replay
            </Link>
            .
          </p>
        </div>
      </section>
      <UseCaseDetails />
      <section aria-label="Billing use case" className="pb-10">
        <div className="glass-card rounded-3xl border p-6 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Billing without building billing.</strong> How
            Replay is wiring plan billing through Airexpay in controlled early access — hosted
            payment links, verified-payment activation, and what is not proven yet.{" "}
            <Link
              to="/use-cases/billing-with-airexpay"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Read the Airexpay billing use case
            </Link>
            .
          </p>
        </div>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
