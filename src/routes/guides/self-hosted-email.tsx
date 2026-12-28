import { createFileRoute } from "@tanstack/react-router";
import { PillarPage, pillarHead } from "@/components/pillar";
import { seo } from "@/lib/seo";
const FAQS: [string, string][] = [
  [
    "Can I self-host transactional email?",
    "Replay source and Docker self-host pack (beta) are public under AGPL-3.0. Managed Replay is live today. In general, self-hosting means a mail engine such as Postal on a server with port 25 and reverse DNS.",
  ],
  ["What does self-hosted cost?", "Replay self-hosting is free (beta pack in the repo) — you pay your own server and mail engine. Managed Replay: free trial, then $9, $19 or $49/month."],
];
export const Route = createFileRoute("/guides/self-hosted-email")({
  head: () =>
    pillarHead(
      "/guides/self-hosted-email",
      "Self-hosted transactional email: complete guide — Replay",
      "What self-hosting would need — infrastructure, DNS, port 25, reverse DNS, cost and control. Replay Docker self-host pack is beta in the repo; AGPL source repo is public; managed Replay is live today.",
      FAQS.map(([q, a]) => ({ q, a })),
      seo,
    ),
  component: Page,
});
function Page() {
  return (
    <PillarPage
      eyebrow="Self-hosted email guide"
      title="Self-hosted transactional email: complete guide"
      lead="What self-hosting would need — infrastructure, DNS, port 25, reverse DNS, cost and control. Replay Docker self-host pack is beta in the repo; AGPL source repo is public; managed Replay is live today."
      sections={[
        {
          id: "infrastructure",
          title: "Infrastructure you need",
          body: [
            "A dedicated server with stable public IPv4, outbound port 25, reverse DNS control and backups. Postal needs 2 CPU, 4 GB RAM and 25 GB disk as a starting point.",
          ],
        },
        {
          id: "dns",
          title: "DNS and authentication",
          body: [
            "A/AAAA for the mail host, SPF, DKIM, DMARC and return-path records aligned with your engine.",
          ],
        },
        {
          id: "cost",
          title: "Cost and control",
          body: [
            "Replay self-hosting is free with the beta pack in the repo; you pay your own infrastructure. Managed plans start at $9/month after a free trial.",
          ],
        },
        {
          id: "operations",
          title: "Operating it well",
          body: [
            "Monitor queues, bounces and complaints; keep suppressions clean; patch and back up the stack.",
          ],
        },
      ]}
      faqs={FAQS.map(([q, a]) => ({ q, a }))}
      articles={[
        { slug: "why-self-hosted-email", title: "Why self-hosted transactional email" },
        {
          slug: "self-hosted-email-vs-resend-sendgrid",
          title: "Self-hosted email vs Resend and SendGrid",
        },
      ]}
    />
  );
}
