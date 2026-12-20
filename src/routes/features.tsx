import { createFileRoute } from "@tanstack/react-router";
import {
  Activity, Ban, Bot, CreditCard, Globe, Inbox, KeyRound, LayoutTemplate,
  Mail, PenLine, RotateCcw, ScrollText, Server, Webhook,
} from "lucide-react";
import type { ReactNode } from "react";
import { AgentFlow, CtaBand, FeatureGrid, PageHero, PublicPage } from "@/components/public-layout";
import { Reveal } from "@/components/reveal";
import { AutomationShowcase } from "@/components/automation-showcase";
import { seo } from "@/lib/seo";

const d = "Replay features: HTTP email API, mailbox, verified domains, signed webhooks, suppressions and a full message log — managed today; self-hosting on the roadmap, not public yet.";
export const Route = createFileRoute("/features")({
  head: () => seo("/features", "Features — Replay", d),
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
      <PageHero eyebrow="Features" title="Everything Replay does" lead={d} />
      <Section eyebrow="Send" title="Send from your own domain" lead="One API, verified senders, and a mailbox for humans — the same infrastructure behind both."
        items={[
          { icon: <Mail />, title: "HTTP sending API", body: "POST /api/public/emails with bearer API-key auth and validation errors you can act on." },
          { icon: <Inbox />, title: "Mailbox", body: "Inbox, sent, drafts, search and threads for your brand addresses. Free users get one mailbox, 150 sends/day max." },
          { icon: <PenLine />, title: "Compose", body: "Write and send from the dashboard without code, from a verified domain." },
          { icon: <Bot />, title: "MCP, SDK & CLI", body: "Agents and developers connect through MCP, SDK or CLI with the same API key and sender rules." },
        ]} />
      <Section eyebrow="Control" title="Control who can send" lead="Keys, domains and suppressions are enforced before anything leaves."
        items={[
          { icon: <KeyRound />, title: "API keys", body: "Create and revoke keys in the dashboard; secrets are shown once and hashed at rest." },
          { icon: <Globe />, title: "Verified sending domains", body: "Ownership, DKIM and MAIL FROM verified before a domain can send. Root mail stays untouched." },
          { icon: <Ban />, title: "Suppressions", body: "Bounce and complaint suppressions checked before sending, so bad addresses are not mailed again." },
          { icon: <CreditCard />, title: "Payment your way", body: "Whop or Contra in USD, EPS in BDT. Plan activates after verified payment; trial needs no card." },
        ]} />
      <Section eyebrow="Observe" title="See every state change" lead="No black box: stored messages, signed events and delivery status you can inspect."
        items={[
          { icon: <ScrollText />, title: "Email log", body: "Every accepted message stored with payload, recipients and status." },
          { icon: <Webhook />, title: "Signed webhooks", body: "Timestamped HMAC-SHA256 signatures on every event delivery, with a delivery log." },
          { icon: <Activity />, title: "Delivery status", body: "Sent, delivered, bounced and complained states from real provider events." },
          { icon: <RotateCcw />, title: "Message inspection", body: "Open a stored message, see its timeline and payload, and fix the cause instead of guessing." },
        ]} />
      <Section eyebrow="Roadmap" title="Honestly not live yet" lead="Labelled roadmap, never sold as available today."
        items={[
          { icon: <Server />, title: "SMTP submission (roadmap)", body: "Credentials-based SMTP sending is on the roadmap — use the HTTP API today." },
          { icon: <LayoutTemplate />, title: "Templates (roadmap)", body: "Reusable HTML templates with preview are on the roadmap — send HTML/text from your code today." },
          { icon: <Server />, title: "Public self-host pack (roadmap)", body: "Managed Replay is live today. The public self-host install pack is on the roadmap; the repository is not public yet." },
        ]} />
      <AutomationShowcase />
      <AgentFlow />
      <CtaBand />
    </PublicPage>
  );
}
