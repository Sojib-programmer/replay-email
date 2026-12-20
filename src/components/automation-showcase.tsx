import { ArrowRight, Bell, Bot, KeyRound, Mail, Receipt, ShoppingBag, Webhook } from "lucide-react";
import { Reveal } from "@/components/reveal";

const TRIGGERS = [
  { icon: <KeyRound />, label: "OTP", body: "Sign-in code sent, logged, expired cleanly." },
  { icon: <Mail />, label: "Welcome", body: "New user greeted from your domain." },
  { icon: <Receipt />, label: "Invoice", body: "Payment due, paid, failed — each state mailed." },
  { icon: <ShoppingBag />, label: "Order", body: "Confirmed, shipped, delivered updates." },
  { icon: <Bell />, label: "Alert", body: "System alert reaches a human fast." },
] as const;

/** Automation showcase: product event → Replay → webhook/MCP proof.
 *  Visual only, honest copy, reduced-motion safe via Reveal. */
export function AutomationShowcase() {
  return (
    <Reveal as="section" aria-label="Automation use cases" className="border-t border-border/60 py-14 sm:py-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Automation</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        One event. Email sent. Proof returned.
      </h2>
      <p className="mt-3 max-w-2xl leading-[1.7] text-muted-foreground">
        Your product fires the event. Replay sends from your verified domain, stores the message,
        and reports every state back by signed webhook — or your AI agent drives it through MCP.
      </p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {TRIGGERS.map((t, i) => (
          <Reveal key={t.label} as="article" delay={i * 70} className="premium-card rounded-2xl border bg-card p-5">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-5">
              {t.icon}
            </span>
            <h3 className="mt-4 font-semibold tracking-tight">{t.label}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
          </Reveal>
        ))}
      </div>
      <Reveal delay={120} className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border bg-card px-5 py-4 text-sm">
        <span className="font-semibold">Product event</span>
        <ArrowRight aria-hidden="true" className="size-4 text-primary" />
        <span className="font-semibold text-primary">Replay API / Mailbox</span>
        <ArrowRight aria-hidden="true" className="size-4 text-primary" />
        <span className="inline-flex items-center gap-1.5"><Webhook aria-hidden="true" className="size-4 text-primary" /> Signed webhook</span>
        <span aria-hidden="true" className="text-muted-foreground">·</span>
        <span className="inline-flex items-center gap-1.5"><Bot aria-hidden="true" className="size-4 text-primary" /> MCP for agents</span>
        <span aria-hidden="true" className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">Full log, every state</span>
      </Reveal>
    </Reveal>
  );
}
