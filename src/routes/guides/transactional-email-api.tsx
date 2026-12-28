import { createFileRoute } from "@tanstack/react-router";
import { PillarPage, pillarHead } from "@/components/pillar";
import { seo } from "@/lib/seo";
const FAQS: [string, string][] = [
  [
    "What is a transactional email API?",
    "An HTTPS interface for product-triggered mail such as receipts and password resets, with delivery status back to your app.",
  ],
  ["How are API keys secured?", "Shown once, stored as hashes, revocable per environment."],
];
export const Route = createFileRoute("/guides/transactional-email-api")({
  head: () =>
    pillarHead(
      "/guides/transactional-email-api",
      "Transactional email API: developer guide — Replay",
      "Send receipts, resets and alerts with an API you own: keys, verified domains, webhooks, logs and replay.",
      FAQS.map(([q, a]) => ({ q, a })),
      seo,
    ),
  component: Page,
});
function Page() {
  return (
    <PillarPage
      eyebrow="Transactional email API guide"
      title="Transactional email API: developer guide"
      lead="Send receipts, resets and alerts with an API you own: keys, verified domains, webhooks, logs and replay."
      sections={[
        {
          id: "sending",
          title: "Sending with the API",
          body: [
            "POST a message with an API key, verified sender domain, recipients, subject and HTML/text body.",
            "Per-environment keys are shown once and stored as hashes.",
          ],
        },
        {
          id: "webhooks",
          title: "Webhooks and status",
          body: [
            "Signed HMAC-SHA256 webhooks report queued, sent and failed states to your systems.",
            "Verify signatures and timestamps before trusting an event.",
          ],
        },
        {
          id: "reliability",
          title: "Logs, retry and replay",
          body: [
            "Every accepted message is stored with payload and status.",
            "Inspect failures in the dashboard and replay after fixing configuration.",
          ],
        },
        {
          id: "smtp",
          title: "API or SMTP",
          body: [
            "Use the HTTP API for product events, or SMTP submission for existing apps (self-host pack today; managed endpoint in provisioning).",
          ],
        },
      ]}
      faqs={FAQS.map(([q, a]) => ({ q, a }))}
      articles={[
        {
          slug: "transactional-email-api-guide",
          title: "Transactional email API guide for developers",
        },
        { slug: "message-replay-and-recovery", title: "Message replay and recovery" },
      ]}
    />
  );
}
