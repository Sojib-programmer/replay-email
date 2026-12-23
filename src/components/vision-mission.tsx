import { Eye, Rocket } from "lucide-react";

import { IconChip } from "@/components/icon-chip";

const CARDS = [
  {
    icon: Eye,
    eyebrow: "Vision",
    title: "Clearer email for every product team",
    body: "Product teams should be able to see what they sent, understand delivery events, and investigate failures without piecing together disconnected records.",
  },
  {
    icon: Rocket,
    eyebrow: "Mission",
    title: "Make sending simple. Make status visible.",
    body: "Bring verified domains, a straightforward API, signed webhooks, and message history into one managed workspace.",
  },
] as const;

/** Vision + mission premium icon cards, shared by homepage strip and About. */
export function VisionMission() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {CARDS.map((c) => (
        <article key={c.eyebrow} className="feature-card glass-card rounded-3xl border p-7">
          <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
            <c.icon />
          </IconChip>
          <p className="mt-5 font-mono text-xs font-bold tracking-[0.22em] text-primary uppercase">
            {c.eyebrow}
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-balance">{c.title}</h3>
          <p className="mt-3 leading-relaxed text-muted-foreground">{c.body}</p>
        </article>
      ))}
    </div>
  );
}
