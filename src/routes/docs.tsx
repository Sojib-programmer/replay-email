import { createFileRoute } from "@tanstack/react-router";

import { CodeBlock } from "@/components/code-block";
import { PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { useOrigin } from "@/hooks/use-origin";
import { MAX_RECIPIENTS } from "@/lib/email-api";

const description =
  "Connect any app to Replay: HTTP API, TypeScript and Python SDKs, MCP with OAuth for AI agents, webhooks, domains and limits — A to Z.";

export const Route = createFileRoute("/docs")({
  head: () => seo("/docs", "Documentation — Replay", description),
  component: DocsPage,
});

const TOC = [
  ["quickstart", "Quickstart"],
  ["connect", "Connect your app"],
  ["sdks", "SDKs & languages"],
  ["api", "API reference"],
  ["domains", "Domain & DNS"],
  ["webhooks", "Webhooks"],
  ["mcp", "MCP for AI agents"],
  ["smtp", "SMTP"],
  ["mailbox", "Mailbox & templates"],
  ["limits", "Plans & limits"],
  ["errors", "Errors"],
  ["security", "Security"],
  ["faq", "FAQ"],
] as const;

const FIELDS = [
  ["from", "string", 'Sender, "Name <you@yourdomain.com>" or bare. Domain must be verified.'],
  ["to", "string | string[]", `One address or up to ${MAX_RECIPIENTS} total recipients (to+cc+bcc).`],
  ["cc / bcc", "string[]", "Optional. Count toward caps and the trial limit."],
  ["reply_to", "string", "Optional single reply-to address."],
  ["subject", "string", "Required, max 998 characters."],
  ["html / text", "string", "Provide html, text or both. Max 500,000 characters each."],
] as const;

const ENDPOINTS = [
  ["POST", "/api/public/emails", "Send. Returns { id, status }."],
  ["GET", "/api/public/emails?limit=20", "List recent emails on your account."],
  ["GET", "/api/public/emails/{id}", "One email, current status."],
  ["POST", "/api/public/mcp", "MCP server (Streamable HTTP): 5 tools, OAuth 2.1 or API key."],
] as const;

const ERRORS = [
  ["401", "unauthorized", "API key missing or invalid."],
  ["400", "invalid_json", "Body is not valid JSON."],
  ["422", "validation_error", "A field is missing or malformed; the message names it."],
  ["403", "domain_not_verified", "The from domain is not verified on your account."],
  ["422", "suppressed_recipient", "A recipient is suppressed; nothing is sent."],
  ["403", "sending_paused", "Too many hard bounces (10%+) or spam complaints (0.5%+) in 7 days. Clean your list."],
  ["429", "rate_limited", "Over plan rate (trial 30 · Launch 120 · Starter 300 · Growth 600 /min). Back off."],
  ["429", "trial_limit_reached", "200-recipient free-trial cap reached."],
  ["429", "trial_recipient_limit", "Free trial: 25 different outside recipients per 24 hours reached."],
  ["404", "not_found", "No email with that id on your account."],
  ["500", "internal_error", "Our side failed; the message says what. Retry with the same Idempotency-Key."],
] as const;

const DOC_FAQS = [
  [
    "How does deliverability work?",
    "Managed sending runs through Amazon SES with SPF and DKIM on your verified sending subdomain, a custom MAIL FROM domain, and a DMARC record you publish (the starting record is monitor-only p=none). No provider can guarantee inbox placement — authentication, consent and list hygiene decide it, and the email log shows every outcome.",
  ],
  [
    "What happens on bounces and complaints?",
    "Permanent bounces and spam complaints join your suppression list automatically and arrive by signed webhook (email.bounced, email.complained, email.delivered). Transient bounces are recorded but do not suppress.",
  ],
  [
    "Where is my data processed?",
    "Managed sending is processed in the EU (Amazon SES, eu-north-1) today. The AGPL source is public; the tested Docker self-host pack is beta in the repo, so there is no supported self-hosted deployment yet.",
  ],
  [
    "How do I migrate from Resend?",
    "Verify your domain, create an API key, point your client at the Replay base URL. Send fields match (from, to, subject, html, text) — most integrations change the key, base URL and sender domain, then test on the free trial before switching production.",
  ],
  [
    "What support do I get?",
    "Reach us through the contact page. We do not publish an SLA we cannot prove.",
  ],
] as const;

function DocsPage() {
  const origin = useOrigin();
  const curl = `curl -X POST ${origin}/api/public/emails \\
  -H "Authorization: Bearer rp_your_api_key" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: welcome-user-42" \\
  -d '{
    "from": "Acme <hello@acme.com>",
    "to": ["ada@example.com"],
    "subject": "Welcome aboard",
    "html": "<p>Glad you are here.</p>"
  }'

# 200 OK
{ "id": "5f0c…", "status": "sent" }`;
  const ts = `import { Replay } from "@replay-email/sdk";

const replay = new Replay({ apiKey: process.env.REPLAY_API_KEY! });

const sent = await replay.emails.send(
  {
    from: "hello@yourapp.com", // verified domain
    to: "user@example.com",
    subject: "Welcome",
    text: "Your account is ready.",
  },
  { idempotencyKey: "welcome-user-42" }, // safe retries, 24h
);
const one = await replay.emails.get(sent.id); // status incl. delivered`;
  const py = `import os
from replay_email import Replay

replay = Replay(api_key=os.environ["REPLAY_API_KEY"])

sent = replay.emails.send(
    from_="hello@yourapp.com",  # verified domain
    to="user@example.com",
    subject="Welcome",
    text="Your account is ready.",
    idempotency_key="welcome-user-42",  # safe retries, 24h
)
one = replay.emails.get(sent["id"])  # status incl. delivered`;
  const mcp = `# Any MCP client (ChatGPT, Claude, Gemini, Grok, Cursor…)
# Add one remote MCP server URL — OAuth sign-in, no key to copy:
https://replay.email/api/public/mcp

# Tools: send_email · list_emails · get_email
#        list_domains · list_suppressions
# Scopes you approve: email:send · email:read
#                     domains:read · suppressions:read`;
  const verify = `import { createHmac, timingSafeEqual } from "node:crypto";

// rawBody: request body exactly as received, before JSON.parse
export function isFromReplay(rawBody, headers, secret) {
  const timestamp = headers["replay-timestamp"];
  const expected = createHmac("sha256", secret)
    .update(\`\${timestamp}.\${rawBody}\`).digest("hex");
  const given = headers["replay-signature"] ?? "";
  return given.length === expected.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}`;
  const event = `{
  "type": "email.delivered",
  "created_at": "2026-12-08T19:40:00.000Z",
  "data": {
    "email_id": "5f0c…",
    "from": "Acme <hello@acme.com>",
    "to": ["ada@example.com"],
    "subject": "Welcome aboard"
  }
}`;

  return (
    <PublicPage>
      <div className="pb-24">
        <p className="pt-10 font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Developer documentation
        </p>
        <h1 className="mt-2 text-4xl font-semibold">Send email. Prove it arrived.</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          One API for your product, your backend and your AI agents — from your verified domain,
          with a delivery record on every send. Free trial: 200 recipients, no card.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href="/auth"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
          >
            Start free — 200 recipients
          </a>
          <a href="/pricing" className="rounded-md border px-5 py-2.5 text-sm font-medium">
            Plans from $9/month
          </a>
        </div>

        <nav aria-label="Documentation sections" className="mt-8 flex flex-wrap gap-2">
          {TOC.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {label}
            </a>
          ))}
        </nav>

        <Section id="quickstart" title="Quickstart — first email in 3 steps">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>
              <a className="text-foreground underline" href="/auth">
                Create your account
              </a>{" "}
              — Google, Microsoft or email sign-in. Create an API key; it is shown once.
            </li>
            <li>Add your sending domain and publish the DNS records shown. Press Verify.</li>
            <li>Send one request. Watch it land in the email log with its final status.</li>
          </ol>
          <CodeBlock code={curl} title="Send an email — cURL" />
          <Note>
            Every email Replay sends — API, MCP, Compose, Mailbox and test sends, on every plan —
            carries a small “Powered by Replay” footer linking to replay.email, appended to the
            HTML and plain-text bodies once, centrally. You never add it yourself.
          </Note>
        </Section>

        <Section id="connect" title="Connect your app — three routes">
          <div className="grid gap-3 sm:grid-cols-3">
            <RouteCard
              title="1 · HTTP API"
              body="Any language, any stack. One POST with a Bearer rp_… key. Idempotent, rate-limited per plan, suppression-checked before sending."
            />
            <RouteCard
              title="2 · SDK"
              body="TypeScript and Python clients in the public repo, plus Go, PHP and Ruby examples. Same API, typed errors, idempotency built in."
            />
            <RouteCard
              title="3 · MCP + OAuth"
              body="Other companies' apps and AI agents connect by URL and approve scoped permissions with OAuth 2.1 — no API key shared, revoke any time."
            />
          </div>
          <Note>
            Account sign-in supports Google and Microsoft OAuth plus email/password. Sending
            itself always uses your API key or an approved MCP OAuth grant — an agent or partner
            app never gets your password, and cannot verify domains, mint keys or send past your
            plan limits.
          </Note>
        </Section>

        <Section id="sdks" title="SDKs & languages">
          <p className="text-sm text-muted-foreground">
            TypeScript (<code className="font-mono text-foreground">@replay-email/sdk</code>,
            packages/sdk) and Python (<code className="font-mono text-foreground">replay_email</code>,
            packages/sdk-python, stdlib only) ship in the public repository — install from the
            repo today; npm/PyPI registry publishing is not done yet, so registry installs will
            not find them. Go, PHP and Ruby starter examples live in packages/examples. Any other
            language: plain HTTPS + JSON, exactly like the cURL above.
          </p>
          <CodeBlock code={ts} title="TypeScript" />
          <CodeBlock code={py} title="Python" />
        </Section>

        <Section id="api" title="API reference">
          <p className="text-sm text-muted-foreground">
            Base URL <code className="font-mono text-foreground">{origin}</code>. Authenticate
            every request:{" "}
            <code className="font-mono text-foreground">Authorization: Bearer rp_…</code>. Keys
            are shown once and stored only as a hash. The sender domain must be verified before
            anything sends. Send returns 200 with status queued, sent or failed; delivered,
            bounced and complained arrive by webhook and update the log — delivered means the
            receiving server accepted the message, not inbox placement or an open.
          </p>
          <DocTable head={["Method", "Endpoint", "What it does"]} rows={ENDPOINTS} />
          <DocTable head={["Field", "Type", "Notes"]} rows={FIELDS} />
          <Note>
            Safe retries: send an <code className="font-mono">Idempotency-Key</code> header
            (1–255 chars). A repeat within 24 hours returns the original id with{" "}
            <code className="font-mono">deduplicated: true</code> and never sends twice — the
            claim is atomic in the database, so it holds across restarts and parallel retries.
          </Note>
        </Section>

        <Section id="domains" title="Domain & DNS setup">
          <p className="text-sm text-muted-foreground">
            Send from a dedicated subdomain (e.g.{" "}
            <code className="font-mono text-foreground">send.example.com</code> or{" "}
            <code className="font-mono text-foreground">tx.example.com</code>) so transactional
            reputation stays separate from your root mail. The dashboard wizard asks where your
            DNS lives — Cloudflare, GoDaddy, Namecheap, Route 53, Squarespace, Hostinger,
            Porkbun, IONOS, OVHcloud, Gandi, cPanel hosts and other registrars worldwide — then
            formats every record the way that provider expects, with copy buttons, copy-all, a
            downloadable zone file, per-record status and automatic rechecks.
          </p>
          <DocTable
            head={["Type", "Host", "Value"]}
            rows={[
              ["TXT", "_replay.send.example.com", "replay-verify=<token shown in dashboard>"],
              ["TXT (SPF)", "send.example.com", "v=spf1 include:amazonses.com -all"],
              ["CNAME ×3 (DKIM)", "<selector>._domainkey.send.example.com", "Unique per domain — shown in dashboard"],
              ["MX (MAIL FROM)", "mail.send.example.com", "10 feedback-smtp.eu-north-1.amazonses.com"],
              ["TXT (MAIL FROM SPF)", "mail.send.example.com", "v=spf1 include:amazonses.com ~all"],
              ["TXT (DMARC)", "_dmarc.send.example.com", "v=DMARC1; p=none; (monitor first, then tighten)"],
            ]}
          />
          <Note>
            Sending unlocks only when ownership, DKIM and MAIL FROM verify. One SPF record per
            host — merge includes, never add a second. DMARC p=none only monitors; keep a
            stricter existing policy rather than weakening it for Replay. One step is still
            assisted today: authorising a brand-new sending identity on our side, confirmed with
            you during onboarding.
          </Note>
        </Section>

        <Section id="webhooks" title="Webhooks — proof, pushed to you">
          <p className="text-sm text-muted-foreground">
            Signed POST on every state change: email.queued, email.sent, email.delivered,
            email.bounced, email.complained. Headers{" "}
            <code className="font-mono text-foreground">replay-timestamp</code> and{" "}
            <code className="font-mono text-foreground">replay-signature</code> (hex HMAC-SHA256
            of <code className="font-mono text-foreground">timestamp.body</code>). Failed
            deliveries retry with backoff and are logged; a dead endpoint is circuit-broken, not
            hammered. Webhook targets are SSRF-guarded (private/reserved addresses refused).
          </p>
          <p className="text-sm text-muted-foreground">
            New endpoints confirm before they receive events. Endpoints on a domain you verified
            are confirmed automatically. Any other endpoint gets one signed{" "}
            <code className="font-mono text-foreground">endpoint.verification</code> request:
            reply with its <code className="font-mono text-foreground">challenge</code> value, or
            paste the value into the dashboard within an hour.
          </p>
          <CodeBlock code={event} title="email.delivered" />
          <CodeBlock code={verify} title="Verify the signature" />
        </Section>

        <Section id="mcp" title="MCP for AI agents & other apps">
          <p className="text-sm text-muted-foreground">
            Replay is an outbound MCP server other companies' apps connect to: add the URL in
            ChatGPT, Claude, Gemini, Grok, Cursor or your own agent framework. OAuth 2.1 with
            PKCE and dynamic client registration — the user signs in to Replay (Google, Microsoft
            or email), sees exactly which scopes are requested, and approves or declines. Tokens
            are hashed, short-lived and rotating; disconnecting revokes access. API keys still
            work for headless SDK/CLI use.
          </p>
          <CodeBlock code={mcp} title="Connect an agent" />
          <Note>
            Same verified-domain rule, trial cap, rate limit and Powered by Replay footer as the
            HTTP API. Discovery:{" "}
            <code className="font-mono">
              /.well-known/oauth-protected-resource/api/public/mcp
            </code>
            .
          </Note>
        </Section>

        <Section id="smtp" title="SMTP submission">
          <p className="text-sm text-muted-foreground">
            Any app that speaks SMTP — WordPress, Laravel, Django, legacy code — can send
            through Replay with no code change. Same verified-domain, quota, suppression,
            log and webhook rules as the API; the Powered by Replay footer applies too.
          </p>
          <DocTable
            head={["Setting", "Value"]}
            rows={[
              ["Host", "smtp.replay.email (managed endpoint in provisioning) or your self-hosted host"],
              ["Port", "587 STARTTLS · 465 implicit TLS"],
              ["Username", "replay"],
              ["Password", "Your Replay API key (rp_...) from Dashboard → API keys"],
              ["From", "An address on a domain you verified in Replay"],
            ]}
          />
          <Note>
            TLS is required — authentication is refused before encryption, and there is no
            open relay. Text and HTML bodies, up to 50 recipients and 2 MB per message;
            attachments are rejected until the send API carries them. Self-hosters run it
            today from the Docker pack: <code className="font-mono">docker compose --profile smtp up</code>{" "}
            with a certificate for their SMTP hostname (see packages/smtp-server in the repo).
          </Note>
        </Section>

        <Section id="mailbox" title="Mailbox, templates & forwarding">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>
              <strong className="text-foreground">Mailbox</strong> — webmail for people:
              compose, drafts, sent history and search from your verified domain. Receiving into
              the mailbox is live and enabled per domain by us (managed setup, one MX record):
              ask us to switch your domain on and replies land in this inbox. It is not a
              self-serve toggle yet, so existing mail is never broken by a blind MX change.
            </li>
            <li>
              <strong className="text-foreground">Templates</strong> — 7 starters (OTP, welcome,
              password reset, invoice, order, alert, newsletter) load into Compose in one click;
              sending is blocked while any {"{{placeholder}}"} remains. Saved template IDs with
              variables are roadmap.
            </li>
            <li>
              <strong className="text-foreground">Forwarding</strong> — paid plans can forward
              hello@yourdomain.com to a verified Gmail inbox (Launch 2 · Starter 5 · Growth 25
              aliases). Concierge pilot: managed setup with you, not a self-serve toggle.
            </li>
            <li>
              <strong className="text-foreground">Suppressions</strong> — bounces and complaints
              suppress automatically; manage the list in the dashboard or read it via MCP.
            </li>
          </ul>
        </Section>

        <Section id="limits" title="Plans & limits — no surprise bills">
          <DocTable
            head={["Plan", "Price", "Included"]}
            rows={[
              ["Free trial", "$0", "200 recipients total, no card · 25 different outside recipients/day · 30 sends/min"],
              ["Launch", "$9/month", "10,000/month · 120/min · 2 mailboxes · 2 forwarding aliases"],
              ["Starter", "$19/month", "50,000/month · 300/min · 3 mailboxes · 5 aliases"],
              ["Growth", "$49/month", "200,000/month · 600/min · 10 mailboxes · 25 aliases"],
              ["Yearly pack", "$90 / $190 / $490 per year", "Launch / Starter / Growth for 365 days, same monthly quota — 2 months free vs monthly"],
              ["Credit packs", "$5 / $10", "5,000 / 15,000 extra sends, valid 12 months, used after monthly quota"],
            ]}
          />
          <Note>
            Hard cap, always: sending pauses at your quota — no automatic overage charges, ever.
            Paid plans activate only after verified payment, for 30 days monthly or 365 days
            yearly; renewal is manual today. Checkout options and exact totals are shown in Billing before you pay.
            SMTP sends count toward the same quota and rate limits as API sends.
          </Note>
        </Section>

        <Section id="errors" title="Errors">
          <p className="text-sm text-muted-foreground">
            JSON with a <code className="font-mono text-foreground">name</code> and{" "}
            <code className="font-mono text-foreground">message</code>. SDKs throw typed errors
            carrying both.
          </p>
          <DocTable head={["Status", "Name", "Meaning"]} rows={ERRORS} />
        </Section>

        <Section id="security" title="Security & data">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>API keys shown once, stored hashed; webhook secrets shown once, rotatable.</li>
            <li>OAuth 2.1 + PKCE for MCP; scoped, hashed, rotating tokens; consent shows the requesting app and redirect host.</li>
            <li>Atomic quota, rate-limit and idempotency claims in Postgres — no double-send races.</li>
            <li>Suppression and abuse controls on every send path; session timeout and login lockout on the dashboard.</li>
            <li>Managed sending processed in the EU (SES eu-north-1). See the DPA and subprocessor pages for the legal detail.</li>
          </ul>
        </Section>

        <Section id="faq" title="FAQ">
          <dl className="grid gap-5">
            {DOC_FAQS.map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold">{q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-lg border p-5">
            <p className="font-semibold">Your first verified send is minutes away.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              200 free recipients, no card, hard caps, proof on every send.
            </p>
            <a
              href="/auth"
              className="mt-3 inline-block rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
            >
              Start free
            </a>
          </div>
        </Section>
      </div>
    </PublicPage>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mt-12 grid scroll-mt-24 gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

function RouteCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

function DocTable({
  head,
  rows,
}: {
  head: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-card text-xs text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")} className="border-b last:border-0">
              {row.map((cell, i) => (
                <td
                  key={i}
                  className={
                    i < 2
                      ? "px-4 py-2.5 font-mono text-xs whitespace-nowrap"
                      : "px-4 py-2.5 text-muted-foreground"
                  }
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
