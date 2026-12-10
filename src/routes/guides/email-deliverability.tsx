import { createFileRoute } from "@tanstack/react-router";
import { PillarPage, pillarHead } from "@/components/pillar";
import { seo } from "@/lib/seo";
const FAQS: [string, string][] = [
  [
    "Why do my emails go to spam?",
    "Usually authentication misalignment, poor IP/domain reputation, or unwanted mail. Fix SPF/DKIM/DMARC first, then list hygiene.",
  ],
  [
    "Does self-hosting improve deliverability?",
    "It gives you control of IP and data; placement still depends on authentication, consent and reputation you build.",
  ],
];
export const Route = createFileRoute("/guides/email-deliverability")({
  head: () =>
    pillarHead(
      "/guides/email-deliverability",
      "Email deliverability: the complete guide to reaching the inbox — Replay.email",
      "Authentication, reputation, bounces, complaints and monitoring — everything that decides inbox or spam, and how Replay.email keeps you in control.",
      FAQS.map(([q, a]) => ({ q, a })),
      seo,
    ),
  component: Page,
});
function Page() {
  return (
    <PillarPage
      eyebrow="Email deliverability guide"
      title="Email deliverability: the complete guide to reaching the inbox"
      lead="Authentication, reputation, bounces, complaints and monitoring — everything that decides inbox or spam, and how Replay.email keeps you in control."
      sections={[
        {
          id: "authentication",
          title: "Authenticate every message",
          body: [
            "SPF, DKIM and DMARC alignment is the foundation. Receivers check that the sending server, signature and visible From domain agree.",
            "Publish one SPF record, sign with DKIM, and move DMARC from monitoring to enforcement once legitimate senders pass.",
          ],
        },
        {
          id: "reputation",
          title: "IP and domain reputation",
          body: [
            "Reputation follows your IP, domain and DKIM identity. Self-hosting means that reputation is yours to build and protect.",
            "Warm new IPs with real consented mail, separate transactional subdomains, and never use artificial engagement.",
          ],
        },
        {
          id: "bounces",
          title: "Bounces, complaints and suppressions",
          body: [
            "Hard bounces and complaints must be suppressed immediately; soft bounces retried with backoff.",
            "Webhook events let your product react automatically instead of mailing dead addresses again.",
          ],
        },
        {
          id: "monitoring",
          title: "Monitoring and recovery",
          body: [
            "Keep a full log of sender, recipients, subject, body and status so failures are inspectable.",
            "Replay stored messages after fixing the cause instead of losing them.",
          ],
        },
      ]}
      faqs={FAQS.map(([q, a]) => ({ q, a }))}
      articles={[
        {
          slug: "emails-going-to-spam-fix",
          title: "Emails going to spam? How to fix deliverability",
        },
        { slug: "email-deliverability-checklist", title: "Email deliverability checklist" },
        { slug: "bounce-handling-guide", title: "Email bounce handling" },
      ]}
    />
  );
}
