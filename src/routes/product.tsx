import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Globe,
  KeyRound,
  Mail,
  RotateCcw,
  ScrollText,
  Webhook,
} from "lucide-react";
import { CtaBand, FeatureGrid, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

const d =
  "Send from your verified domain, inspect message history, and respond to signed delivery events. Transactional email for apps and teams.";
export const Route = createFileRoute("/product")({
  head: () => seo("/product", "Product — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Product" title="Send, inspect, and stay informed" lead={d} />
      <FeatureGrid
        items={[
          {
            icon: <Mail className="size-5" />,
            title: "HTTP API",
            body: "Send with one authenticated POST. Sender domains must be verified first.",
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
            title: "Message inspection",
            body: "Inspect the original message and its status when investigating a failed send.",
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
        <Button asChild variant="ghost"><Link to="/roadmap">Roadmap</Link></Button>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
