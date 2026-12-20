import { Eye, Rocket } from "lucide-react";

import { IconChip } from "@/components/icon-chip";

const CARDS = [
  {
    icon: Eye,
    eyebrow: "Vision",
    title: "Every developer owns their email infrastructure",
    body: "Sending email should not mean renting your IP reputation, your message data and your logs from a provider. We see a web where every product team operates its own sending stack — and answers for it.",
  },
  {
    icon: Rocket,
    eyebrow: "Mission",
    title: "Managed today, open self-hosting on the roadmap — no lock-in",
    body: "Managed Replay is live today; the vision is an open self-hosted release on the roadmap (Docker pack not released yet) with control, transparency and no lock-in: HTTP API, verified domains, signed webhooks and a full message log.",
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
