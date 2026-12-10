import { createFileRoute } from "@tanstack/react-router";
import { PillarPage, pillarHead } from "@/components/pillar";
import { seo } from "@/lib/seo";
const FAQS: [string, string][] = [
  [
    "Can I self-host transactional email?",
    "Yes — Replay.email plus a mail engine such as Postal on a server with port 25 and reverse DNS.",
  ],
  ["What does self-hosted cost?", "$0 software plus your server, IP and bandwidth."],
];
export const Route = createFileRoute("/guides/self-hosted-email")({
  head: () =>
    pillarHead(
      "/guides/self-hosted-email",
      "Self-hosted transactional email: complete guide — Replay.email",
      "Run Replay.email and Postal on your server: infrastructure, DNS, port 25, reverse DNS, cost and control.",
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
      lead="Run Replay.email and Postal on your server: infrastructure, DNS, port 25, reverse DNS, cost and control."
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
            "Community Self-hosted software is $0; you pay your infrastructure provider. Managed plans start at $19/month.",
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
