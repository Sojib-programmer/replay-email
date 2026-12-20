import { Bot, Inbox, MousePointerClick } from "lucide-react";
import { Reveal } from "@/components/reveal";

/** Brand-stack showcase: slogan, plain flow, honest founder story.
 *  No invented metrics, customers or endorsements. */
export function BrandStack() {
  return (
    <Reveal as="section" aria-label="Built for founders and AI developers" className="border-t border-border/60 py-14 sm:py-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Your email. Your infrastructure. Your control.</p>
      <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        Simple for founders. Open for AI developers.
      </h2>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {[
          {
            icon: <MousePointerClick />, title: "Non-technical founder",
            body: "Create account, verify your domain, send from the mailbox. OTP, welcome and invoice email without touching code.",
          },
          {
            icon: <Bot />, title: "AI developer",
            body: "Same account through API, MCP, SDK or CLI. Your agent sends, lists and inspects — same sender rules, same log.",
          },
          {
            icon: <Inbox />, title: "One stack, both sides",
            body: "Mailbox for humans, automation for products. Every message stored, every state reported by signed webhook.",
          },
        ].map((c, i) => (
          <Reveal key={c.title} as="article" delay={i * 80} className="premium-card rounded-2xl border bg-card p-6">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-5">{c.icon}</span>
            <h3 className="mt-4 font-semibold tracking-tight">{c.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
          </Reveal>
        ))}
      </div>
      <Reveal delay={100} className="mt-5 rounded-2xl border bg-card p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Founder story, honestly.</strong> Replay launched
          10 December 2026, founded by Sojib Ahmmed, Founder &amp; CEO of MarketSync Global.
          It runs our own product stack first — managed sending today, self-host path on the
          roadmap, no invented numbers. What is proven is labelled proven; what is not, is not sold as live.
        </p>
      </Reveal>
    </Reveal>
  );
}
