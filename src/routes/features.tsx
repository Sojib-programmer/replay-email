import { createFileRoute } from "@tanstack/react-router";
import {
  Activity, Ban, Bot, CalendarClock, Component, CreditCard, Globe, Inbox, KeyRound, Layers,
  LayoutTemplate, Mail, MousePointerClick, PenLine, RotateCcw, ScrollText, Server, Webhook,
} from "lucide-react";
import type { ReactNode } from "react";
import { AgentFlow, CtaBand, FeatureGrid, PageHero, PublicPage } from "@/components/public-layout";
import { Reveal } from "@/components/reveal";
import { AutomationShowcase } from "@/components/automation-showcase";
import { DashboardPanel } from "@/components/dashboard-showcase";
import { seo } from "@/lib/seo";

const d = "Send through the API or dashboard, verify your domain, and inspect delivery events. Explore Replay’s sending, security, and message history features.";
export const Route = createFileRoute("/features")({
  head: () => seo("/features", "Features — Replay", d),
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" }),
  component: Page,
});

function Section({ eyebrow, title, lead, items }: {
  eyebrow: string; title: string; lead: string;
  items: { icon: ReactNode; title: string; body: string }[];
}) {
  return (
    <Reveal as="section" className="border-t border-border/60 py-12 first:border-0 sm:py-14">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance">{title}</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{lead}</p>
      <div className="mt-8"><FeatureGrid items={items} /></div>
    </Reveal>
  );
}

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Features" title="The tools behind every send" lead={d} />
      <Section eyebrow="Send" title="Send from your own domain" lead="One API, verified senders, and a mailbox for humans — the same infrastructure behind both."
        items={[
          { icon: <Mail />, title: "HTTP sending API", body: "POST /api/public/emails with bearer API-key auth and validation errors you can act on." },
          { icon: <Inbox />, title: "Mailbox", body: "Sent, drafts, search and threads for your brand addresses; inbox receiving is live and enabled per domain by us. Free users get one mailbox, 150 mailbox sends/day max; paid mailbox caps rise by plan, and API rate limits are tiered (30/120/300/600 sends/minute by plan) under the monthly hard cap." },
          { icon: <PenLine />, title: "Compose", body: "Write and send from the dashboard without code, from a verified domain." },
          { icon: <Bot />, title: "MCP, SDK & CLI", body: "Agents connect through live OAuth MCP; TypeScript SDK and CLI ship in the repository, not on npm yet. Same sender rules everywhere." },
        ]} />
      <DashboardPanel variant="mailbox" className="mx-auto max-w-2xl" />
      <Section eyebrow="Control" title="Control who can send" lead="Keys, domains and suppressions are enforced before anything leaves."
        items={[
          { icon: <KeyRound />, title: "API keys", body: "Create and revoke keys in the dashboard; secrets are shown once and hashed at rest." },
          { icon: <Globe />, title: "Verified sending domains", body: "Ownership, DKIM and MAIL FROM verified before a domain can send. Root mail stays untouched." },
          { icon: <Ban />, title: "Suppressions", body: "Bounce and complaint suppressions checked before sending, so bad addresses are not mailed again." },
          { icon: <CreditCard />, title: "Payment your way", body: "Card or invoice in USD, local payment in BDT where available. Your plan starts once payment is confirmed; trial needs no card." },
        ]} />
      <DashboardPanel variant="domains" className="mx-auto max-w-2xl" />
      <Section eyebrow="Observe" title="See every state change" lead="No black box: stored messages, signed events and delivery status you can inspect."
        items={[
          { icon: <ScrollText />, title: "Email log", body: "Every accepted message stored with payload, recipients and status." },
          { icon: <Webhook />, title: "Signed webhooks", body: "Timestamped HMAC-SHA256 signatures on every event delivery, with a delivery log." },
          { icon: <Activity />, title: "Delivery status", body: "Sent, delivered, bounced and complained states from real provider events." },
          { icon: <RotateCcw />, title: "Message inspection", body: "Open a stored message, see its timeline and payload, and fix the cause instead of guessing." },
        ]} />
      <DashboardPanel variant="activity" className="mx-auto max-w-2xl" />
      <Section eyebrow="Roadmap" title="What’s next" lead="These features are planned or in setup, not currently available as self-serve features."
        items={[
          { icon: <Server />, title: "SMTP submission (self-host beta)", body: "STARTTLS 587 / TLS 465, username replay, password = your API key. In the Docker pack today; managed smtp.replay.email endpoint in provisioning." },
          { icon: <LayoutTemplate />, title: "Saved templates (roadmap)", body: "Seven starter templates load into Compose today and copy-ready HTML templates are live in Tools; saved dashboard templates with a template ID and variables are on the roadmap." },
          { icon: <Server />, title: "Docker self-host pack (beta)", body: "Managed Replay is live today. The Docker self-host install pack is in the repo (beta); the source repository is public under AGPL-3.0." },
          { icon: <Inbox />, title: "Inbound receiving (managed pilot)", body: "Receiving is live: a signed relay parses incoming mail into your mailbox, proven on our own addresses. We enable it per domain (managed setup, one MX record) so existing mail is never broken. Forwarding aliases stay a concierge pilot — managed onboarding by us, not self-serve." },
          { icon: <CalendarClock />, title: "Schedule & batch sending (roadmap)", body: "No scheduled-send or batch endpoint yet — send now via API, or queue in your own app. Up to 50 recipients per email across to/cc/bcc." },
          { icon: <MousePointerClick />, title: "Open & link tracking (roadmap)", body: "No open pixel or click rewriting today. Delivered, bounced and complained events are live via signed webhooks." },
          { icon: <Component />, title: "React Email (bring your own)", body: "No official React Email package yet — render React Email to HTML in your app and send that HTML through the API. Copy-ready HTML templates are in Tools." },
          { icon: <Layers />, title: "Official SDKs on npm (roadmap)", body: "TypeScript SDK and CLI exist in the repository; npm publishing is not done yet, so install from the repo today." },
        ]} />
      <AutomationShowcase />
      <AgentFlow />
      <CtaBand />
    </PublicPage>
  );
}
