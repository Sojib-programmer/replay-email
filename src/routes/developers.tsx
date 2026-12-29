import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Package, Terminal } from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { DashboardPanel } from "@/components/dashboard-showcase";
import { IconChip } from "@/components/icon-chip";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Connect your app or AI agent to Replay: HTTP API, TypeScript and Python SDKs, CLI, SMTP and OAuth MCP. One key, verified domains, signed webhooks, delivery proof. Free trial, no card.";
const DEV_FAQS = [
  { q: "How do I send my first email with the Replay API?", a: "Verify your sending domain in the dashboard, create an API key, then POST to https://replay.email/api/public/emails with a Bearer rp_ key. The response is accepted; check the email id or webhooks for Delivered." },
  { q: "Can AI agents connect to Replay?", a: "Yes. Add https://replay.email/api/public/mcp in ChatGPT, Claude or another MCP client and approve OAuth scopes. Tools: send_email, list_emails, get_email, list_domains, list_suppressions. Disconnect revokes access." },
  { q: "Which languages does Replay support?", a: "TypeScript and Python SDKs ship in the repository (not on npm or PyPI yet), plus Go, PHP and Ruby starters. Any language works over HTTPS and JSON." },
];

export const Route = createFileRoute("/developers")({
  head: () => ({
    ...seo("/developers", "Developers — SDK, CLI and MCP — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Developers", path: "/developers" },
        ]),
      ),
      jsonLd({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: DEV_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }),
    ],
  }),
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" }),
  component: Page,
});

const SDK_CODE = `import { Replay } from "@replay-email/sdk";

const replay = new Replay({ apiKey: process.env.REPLAY_API_KEY });

const sent = await replay.emails.send({
  from: "hello@yourapp.com",
  to: "user@example.com",
  subject: "Welcome",
  text: "Your account is ready.",
});

const recent = await replay.emails.list(20);
const one = await replay.emails.get(sent.id);`;

const CLI_CODE = `export REPLAY_API_KEY=rp_…

replay send --from hello@yourapp.com --to user@example.com \\
  --subject "Welcome" --text "Your account is ready."

replay list --limit 20
replay get <email-id>`;

const MCP_CODE = `{
  "mcpServers": {
    "replay": {
      "url": "https://replay.email/api/public/mcp",
      "headers": { "Authorization": "Bearer rp_…" }
    }
  }
}`;

const AI_PROMPT = `Connect my app to Replay (replay.email) for transactional email.

1. Read https://replay.email/llms.txt and https://replay.email/docs first.
2. I will paste my Replay API key (rp_…) — never commit it; read it
   from the REPLAY_API_KEY environment variable.
3. Add the Replay MCP server to your config:
   url https://replay.email/api/public/mcp
   header Authorization: Bearer $REPLAY_API_KEY
   Tools available: send_email, list_emails, get_email, list_domains, list_suppressions.
   The same key also works on POST /api/public/emails.
4. My sending domain must already be verified in the Replay
   dashboard. If a send returns 403 domain_not_verified, stop and
   tell me which domain to verify — do not invent DNS records.
5. Send ONE test email to my own address, then call list_emails /
   get_email and report the id and status. Ask me before any
   further send, and never email real users without my approval.
6. Wire production sends with an Idempotency-Key header, handle
   422 suppressed_recipient and 429 rate_limited / trial_limit_reached,
   and verify webhook signatures (replay-signature HMAC) if you add
   a webhook endpoint.
7. Compare honestly with our current provider (e.g. Resend):
   same from/to/subject/html/text fields, so migration is key +
   base URL + sender domain. Report what Replay does NOT do yet:
   no attachments, SDK/CLI install from
   the repository (not npm yet).`;

function Section({
  icon,
  title,
  body,
  code,
  codeTitle,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  code: string;
  codeTitle: string;
}) {
  return (
    <article className="feature-card glass-card rounded-3xl border p-7">
      <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
        {icon}
      </IconChip>
      <h2 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
      <CodeBlock code={code} title={codeTitle} className="mt-5" />
    </article>
  );
}

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Developers" title="Connect your app. Or your AI agent." lead={d} />
      <div className="mb-10 grid items-center gap-8 lg:grid-cols-2"><div><h2 className="text-2xl font-semibold tracking-tight">Keys and scopes you control</h2><p className="mt-3 leading-[1.7] text-muted-foreground">Create a key in the dashboard, send from a verified domain, watch delivery in Email activity. Agents use OAuth instead of your key — scopes you approve, revoke by disconnecting. Start free with 200 emails, no card; paid plans from $9 with a hard cap and a Powered by Replay footer on every send.</p><p className="mt-4 flex flex-wrap gap-4"><Link to="/auth" className="font-semibold text-primary underline-offset-4 hover:underline">Start free →</Link><Link to="/docs" className="font-semibold text-primary underline-offset-4 hover:underline">API documentation →</Link><Link to="/product" className="font-semibold text-primary underline-offset-4 hover:underline">Dashboard tour →</Link></p></div><DashboardPanel variant="keys" /></div>
      <div className="grid gap-5">
        <Section
          icon={<Package />}
          title="TypeScript SDK"
          body="Typed client for sending, listing and inspecting email. Install from the repository package (packages/sdk) — it is not on the npm registry yet. Create an API key in the dashboard, and point baseUrl at https://replay.email today."
          code={SDK_CODE}
          codeTitle="TypeScript"
        />
        <Section
          icon={<Terminal />}
          title="CLI"
          body="Send and inspect email from the terminal. Authenticate with REPLAY_API_KEY; REPLAY_BASE_URL defaults to the managed service. The CLI ships in packages/cli in the repository — not on the npm registry yet."
          code={CLI_CODE}
          codeTitle="shell"
        />
        <Section
          icon={<Bot />}
          title="MCP server for AI agents"
          body="Replay speaks the Model Context Protocol at /api/public/mcp (Streamable HTTP). Add that one URL in ChatGPT, Claude, Gemini or Grok: OAuth 2.1 sign-in with scoped permissions (email:send, email:read, domains:read, suppressions:read) — no API key to copy. Tools: send_email, list_emails, get_email, list_domains, list_suppressions. API keys still work for SDK/CLI. Same verified-domain rule, trial cap and rate limit; an agent cannot verify domains, mint keys, or bypass limits."
          code={MCP_CODE}
          codeTitle="MCP client config"
        />
        <Section
          icon={<Bot />}
          title="Copy-paste prompt for your AI agent"
          body="Give this to Claude, Cursor, ChatGPT or any MCP-capable agent. It tells the agent to read our docs first, keep your key in an environment variable, send one test only, ask before emailing real users, and compare Replay honestly with your current provider before switching."
          code={AI_PROMPT}
          codeTitle="AI connect prompt — copy and paste"
        />
      </div>
      <p className="mt-8 text-muted-foreground">
        Paid plans can also add inbound forwarding aliases (for example hello@ or team@) to a
        verified Gmail inbox — a concierge pilot with managed setup by us, not a self-serve toggle.
        Mailbox receiving is live separately and enabled per domain by us; and
        reserved names such as support@ are not available as aliases in phase 1. See{" "}
        <Link
          to="/pricing"
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          pricing
        </Link>
        .
      </p>
      <section aria-label="Reliability engineering" className="mt-8 rounded-3xl border p-7">
        <h2 className="text-2xl font-semibold tracking-tight">Built like infrastructure, not a wrapper</h2>
        <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
          <li><strong className="text-foreground">Atomic idempotency.</strong> Send claims run in Postgres under a per-account advisory lock with a 24-hour Idempotency-Key window, so a client retry after a timeout returns the original record instead of sending twice — quota, rate limit and credit debit are decided in the same transaction.</li>
          <li><strong className="text-foreground">SSRF-guarded webhooks.</strong> Every webhook dispatch first resolves the target over DNS-over-HTTPS and refuses private, loopback, link-local and metadata addresses, so a customer endpoint cannot be turned into a probe of internal networks. Payloads are HMAC-SHA256 signed.</li>
          <li><strong className="text-foreground">Dead-letter circuit breaker.</strong> Failed webhook deliveries retry with backoff and stay inspectable in the log; an endpoint that keeps failing is auto-disabled instead of being hammered forever.</li>
          <li><strong className="text-foreground">Tiered rate limits.</strong> 30 sends/minute on the trial, 120 on Launch, 300 on Starter, 600 on Growth — enforced in the same atomic claim, not a best-effort counter.</li>
          <li><strong className="text-foreground">Local rails.</strong> Pay in USD, or in Bangladesh taka via EPS (bKash, Nagad, local cards) from Billing — no dual-currency card needed. Activation follows verified payment.</li>
        </ul>
      </section>
      <p className="mt-8 text-muted-foreground">
        Full endpoint reference in the{" "}
        <Link to="/docs" className="font-semibold text-primary underline-offset-4 hover:underline">
          documentation
        </Link>
        . Sender domains must be verified before anything sends.
      </p>
      <section id="tutorials" aria-label="Community tutorials" className="mt-12 scroll-mt-24 border-t border-border/60 py-10">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Community tutorials</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Learn Replay your way</h2>
        <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">Three tracks, plain steps, no invented results. Follow one, send a real test to yourself, and check Delivered in Email activity.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { t: "Non-technical", steps: ["Verify your domain with the guided wizard", "Write in Mailbox or Compose, plain words", "Load a starter template, replace the blanks", "Check Delivered in Email activity"], href: "/inbox", label: "Start with Mailbox" },
            { t: "Developers", steps: ["Create an API key in the dashboard", "Send with API, TypeScript or Python SDK", "Add Idempotency-Key so retries never double-send", "Verify signed webhooks for delivered and bounced"], href: "/docs", label: "Read the API docs" },
            { t: "AI agents", steps: ["Add the MCP URL in your agent", "Approve OAuth scopes you choose", "Ask the agent to send one test to you", "Confirm status, then approve real sends"], href: "/use-cases/ai-agents", label: "AI-agent guide" },
          ].map((c) => (
            <article key={c.t} className="feature-card glass-card rounded-3xl border p-6">
              <h3 className="text-xl font-semibold tracking-tight">{c.t}</h3>
              <ol className="mt-4 grid list-decimal gap-2.5 pl-5 leading-relaxed text-muted-foreground">
                {c.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <p className="mt-5"><Link to={c.href} className="font-semibold text-primary underline-offset-4 hover:underline">{c.label} →</Link></p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-muted-foreground">Built something with Replay? Share your tutorial through <Link to="/contact" className="font-semibold text-primary underline-offset-4 hover:underline">contact</Link> — honest proof only, we link community work with credit.</p>
      </section>
      <DashboardPanel variant="webhooks" className="mx-auto mt-10 max-w-2xl" />
      <section aria-label="Developer FAQ" className="mt-12 border-t border-border/60 py-10"><h2 className="text-3xl font-semibold tracking-[-0.03em]">Developer questions</h2><div className="mt-6 grid gap-6 md:grid-cols-3">{DEV_FAQS.map((f) => (<div key={f.q}><h3 className="font-semibold">{f.q}</h3><p className="mt-1.5 leading-relaxed text-muted-foreground">{f.a}</p></div>))}</div></section>
      <CtaBand />
    </PublicPage>
  );
}
