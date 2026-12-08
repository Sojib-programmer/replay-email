import { createFileRoute } from "@tanstack/react-router";

import { CodeBlock } from "@/components/code-block";
import { SiteHeader } from "@/components/site-header";
import { useOrigin } from "@/hooks/use-origin";
import { MAX_RECIPIENTS } from "@/lib/email-api";

const description = "Send your first email with the Replay API: authentication, request fields, errors and webhook signatures.";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation — Replay" },
      { name: "description", content: description },
      { property: "og:title", content: "Documentation — Replay" },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DocsPage,
});

const FIELDS = [
  ["from", "string", 'Sender, "Name <you@yourdomain.com>" or a bare address. The domain must be verified.'],
  ["to", "string | string[]", `One address or up to ${MAX_RECIPIENTS}.`],
  ["subject", "string", "Required."],
  ["html", "string", "HTML body. Provide html, text or both."],
  ["text", "string", "Plain-text body."],
] as const;

const ERRORS = [
  ["401", "unauthorized", "The API key is missing or invalid."],
  ["400", "invalid_json", "The body is not valid JSON."],
  ["422", "validation_error", "A field is missing or malformed; the message names it."],
  ["403", "domain_not_verified", "The from domain is not verified on your account."],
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

# 200
{ "id": "5f0c…", "status": "queued" }`;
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
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-24">
        <h1 className="pt-10 text-4xl font-semibold">Documentation</h1>
        <p className="mt-3 text-muted-foreground">{description}</p>

        <Section title="Quickstart">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>Sign in and create an API key. Copy it; it is shown once.</li>
            <li>Add your sending domain, publish the TXT record, and press Verify.</li>
            <li>Send a request with the key as a bearer token.</li>
          </ol>
          <CodeBlock code={send} title="Send an email" />
        </Section>

        <Section title="Request fields">
          <DocTable head={["Field", "Type", "Notes"]} rows={FIELDS} />
        </Section>

        <Section title="Retrieve an email">
          <CodeBlock code={retrieve} />
        </Section>

        <Section title="Errors">
          <p className="text-sm text-muted-foreground">
            Errors return JSON with a <code className="font-mono text-foreground">name</code> and a <code className="font-mono text-foreground">message</code>.
          </p>
          <DocTable head={["Status", "Name", "Meaning"]} rows={ERRORS} />
        </Section>

        <Section title="Webhooks">
          <p className="text-sm text-muted-foreground">
            Each delivery is a POST with a <code className="font-mono text-foreground">replay-timestamp</code> header and a{" "}
            <code className="font-mono text-foreground">replay-signature</code> header: the hex HMAC-SHA256 of{" "}
            <code className="font-mono text-foreground">timestamp.body</code>, keyed with the endpoint's signing secret.
          </p>
          <CodeBlock code={event} title="email.queued" />
          <CodeBlock code={verify} title="verify.js" />
        </Section>
      </main>
    </div>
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

function DocTable({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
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
                <td key={i} className={i < 2 ? "px-4 py-2.5 font-mono text-xs whitespace-nowrap" : "px-4 py-2.5 text-muted-foreground"}>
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
