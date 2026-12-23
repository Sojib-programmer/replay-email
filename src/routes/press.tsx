import { createFileRoute } from "@tanstack/react-router";
import { Check, Download, FileArchive, X } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { ProofWall } from "@/components/proof-wall";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Replay press kit: official envelope logo downloads, typography, brand colors, usage rules and company boilerplate for media and partners.";

export const Route = createFileRoute("/press")({
  head: () => ({
    ...seo("/press", "Press kit — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Press kit", path: "/press" },
        ]),
      ),
    ],
  }),
  component: Page,
});

const LOGOS: {
  title: string;
  body: string;
  file: string;
  width: number;
  height: number;
  dark?: boolean;
}[] = [
  {
    title: "Primary lockup",
    body: "Envelope icon with the Replay wordmark. Use this first, on light backgrounds.",
    file: "/press/replay-horizontal.png",
    width: 1334,
    height: 380,
  },
  {
    title: "Stacked lockup",
    body: "Icon above the wordmark, for square placements and social profiles.",
    file: "/press/replay-stacked.png",
    width: 907,
    height: 812,
  },
  {
    title: "Reversed on navy",
    body: "White wordmark on Replay navy, for dark headers, footers and slides.",
    file: "/press/replay-reversed-on-navy.png",
    width: 1334,
    height: 380,
    dark: true,
  },
  {
    title: "Icon only",
    body: "The envelope mark on its own, transparent background, for avatars and app icons.",
    file: "/press/replay-icon.png",
    width: 1024,
    height: 691,
  },
  {
    title: "Mono black",
    body: "Single-colour black lockup for print and one-colour reproduction.",
    file: "/press/replay-mono-black.png",
    width: 1334,
    height: 380,
  },
  {
    title: "Mono white",
    body: "Single-colour white lockup for dark or photographic backgrounds.",
    file: "/press/replay-mono-white.png",
    width: 1334,
    height: 380,
    dark: true,
  },
  {
    title: "Social card",
    body: "1200 × 630 card for link previews and social posts.",
    file: "/press/replay-social-card-1200x630.png",
    width: 1200,
    height: 630,
  },
];

const COLORS = [
  { name: "Navy", hex: "#101B38", role: "Primary — wordmark, headers, dark surfaces" },
  { name: "Indigo", hex: "#635BFF", role: "Accent — links, actions, envelope body" },
  { name: "Mint", hex: "#28C9A8", role: "Highlight — small accents only" },
  { name: "Ink", hex: "#111827", role: "Body text" },
  { name: "Background", hex: "#F8FAFC", role: "Page background" },
] as const;

const DO = [
  "Use the supplied files as they are, keeping the original proportions.",
  "Use the reversed or mono white version on navy and other dark backgrounds.",
  "Keep clearspace around the logo equal to the height of the envelope arrow.",
  "Write the name as “Replay” — “.email” belongs in the domain, not the name.",
] as const;

const DONT = [
  "Do not stretch, rotate, recolor or redraw the logo.",
  "Do not add shadows, outlines, gradients or effects to the mark.",
  "Do not place the logo on busy photos or low-contrast backgrounds.",
  "Do not use the logo to imply endorsement of another product or company.",
] as const;

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Press" title="Replay press kit" lead={d} />

      <ProofWall />

      <section aria-label="Download the press kit" className="pb-14">
        <div className="glass-cta bg-gradient-corporate rounded-3xl p-8 text-primary-foreground sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.22em] uppercase opacity-90">
                <FileArchive aria-hidden="true" className="size-4" /> Full kit
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance">
                Logos, icons, social card and brand sheet in one zip
              </h2>
              <p className="mt-3 leading-relaxed opacity-90">
                Every asset on this page, plus favicons and app icons, in a single download.
              </p>
            </div>
            <Button asChild size="lg" variant="secondary">
              <a href="/press/replay-press-kit.zip" download>
                <Download aria-hidden="true" /> Download press kit (.zip)
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="Logo downloads" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Logo downloads</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          The Replay mark is a navy and indigo envelope with a replay arrow. Download the PNG you
          need — previews below are the actual files.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {LOGOS.map((logo) => (
            <article key={logo.file} className="feature-card glass-card rounded-3xl border p-7">
              <div
                className="flex min-h-36 items-center justify-center rounded-2xl border p-6"
                style={logo.dark ? { backgroundColor: "#101B38" } : undefined}
              >
                <img
                  src={logo.file}
                  alt={`Replay ${logo.title.toLowerCase()}`}
                  width={logo.width}
                  height={logo.height}
                  loading="lazy"
                  className="max-h-28 w-auto max-w-full object-contain"
                />
              </div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">{logo.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{logo.body}</p>
              <p className="mt-4">
                <a
                  href={logo.file}
                  download
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <Download aria-hidden="true" className="size-4" /> Download PNG
                </a>
              </p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          One-page brand sheet:{" "}
          <a
            href="/press/replay-brand-sheet.pdf"
            download
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            PDF
          </a>{" "}
          ·{" "}
          <a
            href="/press/replay-brand-sheet.png"
            download
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            PNG
          </a>
        </p>
      </section>

      <section aria-label="Typography and colors" className="grid gap-5 pb-14 md:grid-cols-2">
        <article className="glass-card rounded-3xl border p-7">
          <h2 className="text-2xl font-semibold tracking-tight">Typography</h2>
          <p className="mt-5 text-4xl font-bold tracking-tight">Replay</p>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Wordmark and headings: <strong className="text-foreground">Inter Bold</strong>. Body
            text: Inter Regular.
          </p>
          <p className="mt-5 font-mono text-lg">replay.email</p>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Code, domains and technical labels:{" "}
            <strong className="text-foreground">JetBrains Mono</strong>.
          </p>
        </article>
        <article className="glass-card rounded-3xl border p-7">
          <h2 className="text-2xl font-semibold tracking-tight">Colors</h2>
          <ul className="mt-5 grid gap-3">
            {COLORS.map((c) => (
              <li key={c.hex} className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="size-10 shrink-0 rounded-xl border"
                  style={{ backgroundColor: c.hex }}
                />
                <span>
                  <strong className="font-semibold">
                    {c.name} <span className="font-mono text-sm font-normal">{c.hex}</span>
                  </strong>
                  <span className="block text-sm text-muted-foreground">{c.role}</span>
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section aria-label="Logo usage rules" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Usage rules</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          Clearspace: keep space around the logo equal to the height of the envelope arrow on all
          sides. Minimum size: lockup 24&nbsp;mm in print or 96&nbsp;px on screen; icon alone
          16&nbsp;px.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <article className="glass-card rounded-3xl border p-7">
            <h3 className="text-xl font-semibold tracking-tight">Do</h3>
            <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
              {DO.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </article>
          <article className="glass-card rounded-3xl border p-7">
            <h3 className="text-xl font-semibold tracking-tight">Don’t</h3>
            <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
              {DONT.map((item) => (
                <li key={item} className="flex gap-2">
                  <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section aria-label="About Replay" className="pb-4">
        <h2 className="text-3xl font-semibold tracking-tight">Boilerplate</h2>
        <div className="glass-card mt-6 rounded-3xl border p-7">
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Replay</strong> (replay.email) is email
            infrastructure for apps and AI agents — API, MCP, mailbox and delivery logs — managed
            by MarketSync Global. Launched 10 December 2026, Replay sends production email for a
            growing ecosystem of live products, from identity and marketplaces to commerce and
            services. The open-source AGPL repo is public; the Docker self-host pack is on the
            roadmap. Replay is a product of{" "}
            <strong className="text-foreground">MarketSync Global</strong>, founded by{" "}
            <strong className="text-foreground">Sojib Ahmmed</strong>, Founder &amp; CEO. Your
            email. Your infrastructure. Your control.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Media and partnership enquiries: use the{" "}
            <a
              href="/contact"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              contact page
            </a>
            .
          </p>
        </div>
      </section>

      <CtaBand />
    </PublicPage>
  );
}
