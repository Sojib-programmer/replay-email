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
  "Replay.email product overview: HTTP API, verified domains, signed webhooks, email activity, and planned SMTP, templates and message replay.";
export const Route = createFileRoute("/product")({
  head: () => seo("/product", "Product — Replay.email", d),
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
            title: "SMTP",
            body: "SMTP submission for existing applications and frameworks.",
            planned: true,
          },
          {
            icon: <KeyRound className="size-5" />,
            title: "API keys",
            body: "Per-environment keys, shown once, stored as hashes. Scopes are planned.",
          },
          {
            icon: <Globe className="size-5" />,
            title: "Domains",
            body: "TXT-record domain verification. DKIM and SPF status views are planned.",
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
            body: "Delivery states, bounce and failure views as delivery comes online.",
            planned: true,
          },
          {
            icon: <RotateCcw className="size-5" />,
            title: "Replay and recovery",
            body: "Re-send a stored message after fixing the cause of a failure.",
            planned: true,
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
