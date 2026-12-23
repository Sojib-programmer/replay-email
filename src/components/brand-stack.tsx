import { Bot, Inbox, MousePointerClick } from "lucide-react";
import { Reveal } from "@/components/reveal";

/** Brand-stack showcase: slogan, plain flow, honest founder story.
 *  No invented metrics, customers or endorsements. */
export function BrandStack() {
  return (
    <Reveal as="section" aria-label="Built for founders and For your app and agents" className="border-t border-border/60 py-14 sm:py-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Your domain. Your messages. Your visibility.</p>
      <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        Simple for founders. Open for For your app and agents.
      </h2>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {[
          {
            icon: <MousePointerClick />, title: "For your team",
            body: "Write and send messages from the dashboard using your verified domain. No code needed.",
          },
          {
            icon: <Bot />, title: "For your app and agent",
            body: "Send through the HTTP API or connect an MCP-compatible agent. Use the same domain rules and message log.",
          },
          {
            icon: <Inbox />, title: "One shared workspace",
            body: "Manual sends and automated messages share one activity log, with signed webhooks for delivery events.",
          },
        ].map((c, i) => (
          <Reveal key={c.title} as="article" delay={i * 80} className="premium-card rounded-2xl border bg-card p-6">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-5">{c.icon}</span>
            <h3 className="mt-4 font-semibold tracking-tight">{c.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
          </Reveal>
        ))}
      </div>

    </Reveal>
  );
}
