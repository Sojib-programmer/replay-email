import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Ban,
  Globe,
  KeyRound,
  LayoutTemplate,
  Mail,
  RotateCcw,
  ScrollText,
  Server,
  Users,
  Webhook,
} from "lucide-react";
import { CtaBand, FeatureGrid, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d = "Replay.email features, with implemented and planned capabilities clearly distinguished.";
export const Route = createFileRoute("/features")({
  head: () => seo("/features", "Features — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Features" title="What Replay does, and what is planned" lead={d} />
      <FeatureGrid
        items={[
          {
            icon: <Mail className="size-5" />,
            title: "HTTP sending API",
            body: "POST /api/public/emails with bearer API-key auth and validation errors you can act on.",
          },
          {
            icon: <Server className="size-5" />,
            title: "SMTP submission",
            body: "Credentials-based SMTP sending for tools that cannot call an HTTP API.",
            planned: true,
          },
          {
            icon: <KeyRound className="size-5" />,
            title: "API keys",
            body: "Create and revoke keys in the dashboard; secrets are shown once and hashed at rest.",
          },
          {
            icon: <Globe className="size-5" />,
            title: "Verified sending domains",
            body: "One TXT record proves ownership before a domain can send.",
          },
          {
            icon: <Webhook className="size-5" />,
            title: "Signed webhooks",
            body: "Timestamped HMAC-SHA256 signatures on every event delivery.",
          },
          {
            icon: <ScrollText className="size-5" />,
            title: "Email log",
            body: "Every accepted message stored with payload, recipients and status.",
          },
          {
            icon: <LayoutTemplate className="size-5" />,
            title: "Templates",
            body: "Reusable HTML templates with preview and editing in the dashboard.",
            planned: true,
          },
          {
            icon: <Ban className="size-5" />,
            title: "Suppressions",
            body: "Bounce and complaint suppression lists checked before sending.",
            planned: true,
          },
          {
            icon: <Users className="size-5" />,
            title: "Team members",
            body: "Workspace members, roles and permissions.",
            planned: true,
          },
          {
            icon: <Activity className="size-5" />,
            title: "Delivery analytics",
            body: "Send volume, delivery states and failure statistics from real events.",
            planned: true,
          },
          {
            icon: <RotateCcw className="size-5" />,
            title: "Message replay",
            body: "Retry or replay a stored message from its detail view.",
            planned: true,
          },
        ]}
      />
      <CtaBand />
    </PublicPage>
  );
}
