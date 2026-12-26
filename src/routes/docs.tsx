import { createFileRoute } from "@tanstack/react-router";

import { CodeBlock } from "@/components/code-block";
import { PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { useOrigin } from "@/hooks/use-origin";
import { MAX_RECIPIENTS } from "@/lib/email-api";

const description =
  "Send your first email with the Replay API: authentication, request fields, errors and webhook signatures.";

export const Route = createFileRoute("/docs")({
  head: () => seo("/docs", "Documentation — Replay", description),
  component: DocsPage,
});

const FIELDS = [
  [
    "from",
    "string",
    'Sender, "Name <you@yourdomain.com>" or a bare address. The domain must be verified.',
  ],
  ["to", "string | string[]", `One address or up to ${MAX_RECIPIENTS}.`],
  ["cc", "string[]", `Optional, up to ${MAX_RECIPIENTS}. Counts toward the trial cap.`],
  ["bcc", "string[]", `Optional, up to ${MAX_RECIPIENTS}. Counts toward the trial cap.`],
  ["reply_to", "string", "Optional single reply-to address."],
  ["subject", "string", "Required, max 998 characters."],
  ["html", "string", "HTML body, max 500,000 characters. Provide html, text or both."],
  ["text", "string", "Plain-text body, max 500,000 characters."],
] as const;

const ENDPOINTS = [
  ["POST", "/api/public/emails", "Send an email. Returns { id, status }."],
  ["GET", "/api/public/emails?limit=20", "List recent emails on your account."],
  ["GET", "/api/public/emails/{id}", "Retrieve one email by id."],
  [
    "POST",
    "/api/public/mcp",
    "MCP server (Streamable HTTP, OAuth 2.1 or API key): send_email, list_emails, get_email, list_domains, list_suppressions.",
  ],
] as const;

const ERRORS = [
  ["401", "unauthorized", "The API key is missing or invalid."],
  ["400", "invalid_json", "The body is not valid JSON."],
  ["422", "validation_error", "A field is missing or malformed; the message names it."],
  ["403", "domain_not_verified", "The from domain is not verified on your account."],
  ["422", "suppressed_recipient", "A recipient is on your suppression list; nothing is sent."],
  ["429", "rate_limited", "Over your plan rate limit (trial 30, Launch 120, Starter 300, Growth 600 sends/minute). Wait and retry with backoff."],
  [
    "429",
    "trial_limit_reached",
    "200-recipient free-trial cap reached; contact us to activate a paid plan.",
  ],
  ["404", "not_found", "No email with that id on your account."],
  ["500", "internal_error", "Something failed on our side; the message says what."],
] as const;

const DOC_FAQS = [
  [
    "How does deliverability work?",
    "Managed sending runs through Amazon SES with SPF and DKIM on your verified sending subdomain, a DMARC record you publish (the starting record we show is monitor-only p=none, not enforcement), and a custom MAIL FROM domain. No provider can guarantee inbox placement — authentication, consent and list hygiene decide it, and the email log shows every outcome.",
  ],
  [
    "What happens on bounces and complaints?",
    "Permanent bounces and spam complaints are added to your suppression list automatically and reported by signed webhook (email.bounced, email.complained, email.delivered). Transient bounces are recorded but do not suppress the address.",
  ],
  [
    "Where is my data processed?",
    "Managed sending is processed in the EU (Amazon SES, eu-north-1) today. Self-hosting is roadmap: the AGPL source is public, but the tested Docker install pack is not released yet, so there is no supported self-hosted deployment today.",
  ],
  [
    "What support do I get?",
    "Reach us through the contact page. We do not publish an SLA we cannot prove;",
  ],
  [
    "How do I migrate from Resend?",
    "Verify your domain in Replay, create an API key, and point your client at the Replay base URL. The send payload uses the same field names (from, to, subject, html, text), so most integrations change the key, the base URL and the sender domain — then test with the free trial before switching production traffic.",
  ],
] as const;

function DocsPage() {
  const origin = useOrigin();
  const send = `curl -X POST ${origin}/api/public/emails \\
  -H "Authorization: Bearer rp_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "from": "Acme <hello@acme.com>",
    "to": ["ada@example.com"],
    "subject": "Welcome aboard",
    "html": "<p>Glad you are here.</p>"
  }'

# 200 OK
{ "id": "5f0c…", "status": "sent" }  // "queued" if no delivery engine is configured`;
  const retrieve = `curl ${origin}/api/public/emails/EMAIL_ID \\
  -H "Authorization: Bearer rp_your_api_key"`;
  const verify = `import { createHmac, timingSafeEqual } from "node:crypto";

// rawBody: the request body exactly as received, before JSON.parse
export function isFromReplay(rawBody, headers, secret) {
  const timestamp = headers["replay-timestamp"];
  const expected = createHmac("sha256", secret).update(\`\${timestamp}.\${rawBody}\`).digest("hex");
  const given = headers["replay-signature"] ?? "";
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}`;
  const event = `{
  "type": "email.queued",
  "created_at": "2026-12-08T19:40:00.000Z",
  "data": {
    "email_id": "5f0c…",
    "from": "Acme <hello@acme.com>",
    "to": ["ada@example.com"],
    "subject": "Welcome aboard",
    "created_at": "2026-12-08T19:40:00.000Z"
  }
}`;

  return (
    <PublicPage>
      <div className="pb-24">
        <h1 className="pt-10 text-4xl font-semibold">Documentation</h1>
        <p className="mt-3 text-muted-foreground">{description}</p>

        <Section title="Quickstart">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>Sign in and create an API key. Copy it; it is shown once.</li>
            <li>Add your sending domain, publish the TXT record, and press Verify.</li>
            <li>Send a request with the key as a bearer token.</li>
          </ol>
          <CodeBlock code={send} title="Send an email" />
          <p className="text-sm text-muted-foreground">
            Every email Replay sends — API, MCP, Compose, Mailbox and test sends, on every plan —
            carries a small “Powered by Replay” footer linking to replay.email, appended to the
            HTML and plain-text bodies. It is added once, centrally, so you do not add it yourself.
          </p>
        </Section>

        <Section title="API reference">
          <p className="text-sm text-muted-foreground">
            Base URL is this site. (The AGPL source repo is public; the Docker self-host pack is on the roadmap.) Every endpoint authenticates
            with your API key as a bearer token:{" "}
            <code className="font-mono text-foreground">Authorization: Bearer rp_…</code>. Keys are
            shown once at creation and stored only as a hash. The sender domain must be verified
            before anything sends.
          </p>
          <DocTable head={["Method", "Endpoint", "What it does"]} rows={ENDPOINTS} />
          <p className="text-sm text-muted-foreground">
            SDK and CLI: the TypeScript SDK (
            <code className="font-mono text-foreground">@replay-email/sdk</code>) and CLI (
            <code className="font-mono text-foreground">@replay-email/cli</code>) ship in the
            repository under <code className="font-mono text-foreground">packages/sdk</code> and{" "}
            <code className="font-mono text-foreground">packages/cli</code> — install them from the
            repo (for example as a workspace or file dependency). They are not published to the npm
            registry yet, so <code className="font-mono text-foreground">npm install</code> from the
            public registry will not find them.
          </p>
        </Section>

        <Section title="Request fields">
          <DocTable head={["Field", "Type", "Notes"]} rows={FIELDS} />
        </Section>

        <Section title="Domain and DNS setup">
          <p className="text-sm text-muted-foreground">
            Use a dedicated sending subdomain, e.g.{" "}
            <code className="font-mono text-foreground">send.example.com</code>, so transactional
            reputation stays separate from your root domain. Add that exact subdomain under Domains;
            the dashboard shows your ownership record. Publish it exactly:
          </p>
          <DocTable
            head={["Type", "Host", "Value"]}
            rows={[
              ["TXT", "_replay.send.example.com", "replay-verify=<token shown in dashboard>"],
              ["TXT (SPF)", "send.example.com", "v=spf1 include:amazonses.com -all"],
              [
                "TXT (DMARC)",
                "_dmarc.send.example.com",
                "v=DMARC1; p=none; (monitor-only starting point — add rua=mailto: reporting you control, then tighten to quarantine/reject after alignment)",
              ],
              [
                "CNAME ×3 (DKIM)",
                "<selector>._domainkey.send.example.com",
                "Unique per domain — provided during managed onboarding",
              ],
              [
                "MX (MAIL FROM)",
                "mail.send.example.com",
                "10 feedback-smtp.eu-north-1.amazonses.com",
              ],
              ["TXT (MAIL FROM SPF)", "mail.send.example.com", "v=spf1 include:amazonses.com ~all"],
            ]}
          />
          <p className="text-sm text-muted-foreground">
            Add your domain in the dashboard: the guided connection system asks where your DNS is
            managed — Cloudflare, GoDaddy, Namecheap, Route 53, Squarespace, Hostinger, Porkbun,
            IONOS, OVHcloud, Gandi, cPanel hosts and other registrars worldwide — then formats every
            host the way that provider expects (full name or relative to your root domain), with
            copy buttons, copy-all, a downloadable zone file, per-record status and automatic
            rechecks. Replay automatically provisions the SES identity and shows the exact
            ownership, DKIM, SPF, DMARC and MAIL FROM records for you to publish. One step is still
            assisted today: authorising a
            new sending identity on our side, so a domain can show verified before sending is fully
            unlocked — we confirm that step with you during onboarding. Sending unlocks only when
            ownership, DKIM and MAIL FROM verify. One SPF record per host only; merge includes
            instead of adding a second record. DMARC p=none only monitors — it does not tell
            receivers to quarantine or reject spoofed mail. If your root domain already publishes
            a stricter DMARC policy, do not weaken it for Replay: keep the stricter policy and
            confirm alignment with us before changing any DMARC record.
          </p>
        </Section>

        <Section title="Idempotency, rate limits and status">
          <p className="text-sm text-muted-foreground">
            Send an <code className="font-mono text-foreground">Idempotency-Key</code> header (1–255
            characters) to make retries safe: a repeat with the same key within 24 hours returns the
            original id and status with{" "}
            <code className="font-mono text-foreground">deduplicated: true</code> and does not send
            again. Keys are stored durably in the database with an atomic claim, so the guarantee
            holds across restarts for the full 24 hours.
          </p>
          <p className="text-sm text-muted-foreground">
            Rate limit by plan: trial 30, Launch 120, Starter 300, Growth 600 sends per minute per account (429 rate_limited; no Retry-After header yet
            — back off exponentially). Free trial: 200 recipients total (to+cc+bcc count), then 429
            trial_limit_reached until a paid plan is activated. Paid plans and credit packs are
            bought from Billing in the dashboard (Whop, Contra or EPS routes shown there) and
            activate only after verified payment — never on a screenshot or redirect alone.
          </p>
          <p className="text-sm text-muted-foreground">
            Send returns 200 with status queued, sent or failed. Later outcomes — delivered,
            bounced, complained — arrive by signed webhook and update the email log; poll GET
            /api/public/emails/{"{id}"} for the current status. Delivered means the receiving mail
            server accepted the message; it does not prove inbox placement or that the recipient
            opened it.
          </p>
        </Section>

        <Section title="Retrieve an email">
          <CodeBlock code={retrieve} />
        </Section>

        <Section title="Errors">
          <p className="text-sm text-muted-foreground">
            Errors return JSON with a <code className="font-mono text-foreground">name</code> and a{" "}
            <code className="font-mono text-foreground">message</code>.
          </p>
          <DocTable head={["Status", "Name", "Meaning"]} rows={ERRORS} />
        </Section>

        <Section title="Webhooks">
          <p className="text-sm text-muted-foreground">
            Each delivery is a POST with a{" "}
            <code className="font-mono text-foreground">replay-timestamp</code> header and a{" "}
            <code className="font-mono text-foreground">replay-signature</code> header: the hex
            HMAC-SHA256 of <code className="font-mono text-foreground">timestamp.body</code>, keyed
            with the endpoint's signing secret.
          </p>
          <CodeBlock code={event} title="email.queued" />
          <CodeBlock code={verify} title="verify.js" />
        </Section>

        <Section title="Connect with an AI agent (MCP)">
          <p className="text-sm text-muted-foreground">
            Replay runs a remote MCP server at{" "}
            <code className="font-mono text-foreground">https://replay.email/api/public/mcp</code>{" "}
            (Streamable HTTP) with five tools: <code className="font-mono text-foreground">send_email</code>,{" "}
            <code className="font-mono text-foreground">list_emails</code>,{" "}
            <code className="font-mono text-foreground">get_email</code>,{" "}
            <code className="font-mono text-foreground">list_domains</code> and{" "}
            <code className="font-mono text-foreground">list_suppressions</code>. Add that one URL
            as a custom connector/app in ChatGPT, Claude, Gemini or Grok — OAuth 2.1 sign-in asks
            you to approve scoped permissions (email:send, email:read, domains:read,
            suppressions:read), no API key to copy. API keys (Bearer rp_…) still work for
            SDK/CLI. Same verified-domain rule, trial cap and rate limit as the HTTP API — an
            agent gets no extra powers: it cannot verify domains, mint keys or email past your
            limits. Discovery:{" "}
            <code className="font-mono text-foreground">
              /.well-known/oauth-protected-resource/api/public/mcp
            </code>
            .
          </p>
        </Section>

        <Section title="Inbound forwarding to Gmail (paid plans)">
          <p className="text-sm text-muted-foreground">
            Paid Launch (2 aliases), Starter (5 aliases) and Growth (25 aliases) can add forwarding addresses such as{" "}
            <code className="font-mono text-foreground">hello@yourdomain.com</code> that deliver to
            a verified Gmail inbox. This is managed setup today, not a self-serve dashboard
            toggle: after your paid plan is activated in writing, we set up the routing with you
            (delegated inbound subdomain by default, so your existing DNS and mail stay untouched),
            and each destination Gmail must click a verification link before mail flows. Forwarding
            aliases are separate from the Replay mailbox: the mailbox UI is live for composing,
            sending, drafts and sent history from your verified domain, while receiving into the
            mailbox is not live yet. Aliases have no catch-all, and replying from Gmail
            shows your Gmail address in this phase. Forwarding never uses your sending subdomain, so
            it cannot affect transactional deliverability. Not available on the free trial; request
            it via the contact page.
          </p>
        </Section>

        <Section title="Deliverability, data and migration">
          <dl className="grid gap-5">
            {DOC_FAQS.map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold">{q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </PublicPage>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 grid gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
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
            <tr key={row[0]} className="border-b last:border-0">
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
