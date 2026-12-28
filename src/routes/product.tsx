import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Globe,
  KeyRound,
  Mail,
  RotateCcw,
  ScrollText,
  Server,
  Webhook,
} from "lucide-react";
import { CtaBand, FeatureGrid, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

const d =
  "Replay product overview: HTTP API, verified domains, signed webhooks, email activity and message replay. SMTP in the self-host pack; templates are roadmap.";
export const Route = createFileRoute("/product")({
  head: () => seo("/product", "Product — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Product" title="Transactional email infrastructure you operate" lead={d} />
      <FeatureGrid
        items={[
          {
            icon: <Mail className="size-5" />,
            title: "HTTP API",
            body: "Send with one authenticated POST. Sender domains must be verified first.",
          },
          {
            icon: <Server className="size-5" />,
            title: "SMTP submission",
            body: "Existing applications send unchanged over STARTTLS with an API key. Self-host pack today; managed endpoint in provisioning.",
          },
          {
            icon: <KeyRound className="size-5" />,
            title: "API keys",
            body: "Per-environment keys, shown once, stored as hashes.",
          },
          {
            icon: <Globe className="size-5" />,
            title: "Domains",
            body: "TXT-record domain verification with DKIM and SPF status.",
          },
          {
            icon: <Webhook className="size-5" />,
            title: "Webhooks",
            body: "HMAC-SHA256 signed event deliveries to your endpoints.",
          },
          {
            icon: <ScrollText className="size-5" />,
            title: "Email activity",
            body: "Searchable log of accepted messages with status and payload.",
          },
          {
            icon: <Activity className="size-5" />,
            title: "Observability",
            body: "Delivery states, bounce and failure views from live delivery events.",
          },
          {
            icon: <RotateCcw className="size-5" />,
            title: "Replay and recovery",
            body: "Re-send a stored message after fixing the cause of a failure.",
          },
        ]}
      />
      <div className="mt-10 flex gap-3">
        <Button asChild>
          <Link to="/docs">Explore documentation</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/features">All features</Link>
        </Button>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
