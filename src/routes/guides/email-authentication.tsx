import { createFileRoute } from "@tanstack/react-router";
import { PillarPage, pillarHead } from "@/components/pillar";
import { seo } from "@/lib/seo";
const FAQS: [string, string][] = [
  ["Do I need all three?", "Yes — SPF, DKIM and DMARC together are the baseline receivers expect."],
  [
    "What breaks authentication?",
    "Forwarding, misaligned subdomains, multiple SPF records and stale DKIM keys.",
  ],
];
export const Route = createFileRoute("/guides/email-authentication")({
  head: () =>
    pillarHead(
      "/guides/email-authentication",
      "SPF, DKIM and DMARC: email authentication guide — Replay.email",
      "Set up and align SPF, DKIM and DMARC so receivers trust your mail.",
      FAQS.map(([q, a]) => ({ q, a })),
      seo,
    ),
  component: Page,
});
function Page() {
  return (
    <PillarPage
      eyebrow="Email authentication guide"
      title="SPF, DKIM and DMARC: email authentication guide"
      lead="Set up and align SPF, DKIM and DMARC so receivers trust your mail."
      sections={[
        {
          id: "spf",
          title: "SPF",
          body: [
            "One TXT record listing servers allowed to send for your domain. Too many lookups or multiple SPF records break it.",
          ],
        },
        {
          id: "dkim",
          title: "DKIM",
          body: [
            "Cryptographic signature on each message; public key in DNS under a selector. Rotate keys and align the signing domain.",
          ],
        },
        {
          id: "dmarc",
          title: "DMARC",
          body: [
            "Policy for alignment failures plus reporting. Start monitoring, fix senders, then enforce quarantine/reject.",
          ],
        },
        {
          id: "alignment",
          title: "Alignment checks",
          body: ["Visible From, SPF domain and DKIM domain must align. Test before enforcing."],
        },
      ]}
      faqs={FAQS.map(([q, a]) => ({ q, a }))}
      articles={[
        { slug: "spf-dkim-dmarc-setup-guide", title: "SPF, DKIM and DMARC setup guide" },
        {
          slug: "emails-going-to-spam-fix",
          title: "Emails going to spam? How to fix deliverability",
        },
      ]}
    />
  );
}
