import { createFileRoute } from "@tanstack/react-router";
import { Apple, Download, MonitorSmartphone, Smartphone } from "lucide-react";
import { IconChip } from "@/components/icon-chip";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Download Replay v1.01: Android APK, plus installable web app instructions and shortcuts for Mac and Windows.";
const APK_SHA256 = "13e4e4bf297c3aa85d8b6775b08228e9d8ab2a8e342bace857d3877878e32db4";

export const Route = createFileRoute("/download")({
  head: () => ({
    ...seo("/download", "Download Replay v1.01 — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Download", path: "/download" },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Download" title="Replay apps — v1.01" lead={d} />

      <div className="grid gap-5 lg:grid-cols-3">
        <article className="feature-card glass-card rounded-3xl border p-7">
          <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
            <Smartphone />
          </IconChip>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight">Android</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Replay v1.01 APK — the full Replay app in a native Android shell, signed and verified
            (APK Signature Scheme v2/v3).
          </p>
          <dl className="mt-4 grid gap-1.5 text-sm text-muted-foreground">
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-foreground">Version</dt>
              <dd>1.01 (101)</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-foreground">Size</dt>
              <dd>112 KB</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-foreground">Package</dt>
              <dd className="font-mono text-xs">email.replay.app</dd>
            </div>
          </dl>
          <p className="mt-3 font-mono text-[11px] leading-relaxed break-all text-muted-foreground">
            SHA-256 {APK_SHA256}
          </p>
          <Button asChild size="lg" className="mt-6 w-full">
            <a href="/downloads/replay-1.01.apk" download>
              <Download aria-hidden="true" /> Download APK v1.01
            </a>
          </Button>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Android may ask you to allow installs from your browser the first time.
          </p>
        </article>

        <article className="feature-card glass-card rounded-3xl border p-7">
          <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
            <Apple />
          </IconChip>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight">Mac</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Install Replay v1.01 as a web app — no separate installer needed:
          </p>
          <ol className="mt-4 grid list-decimal gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Open replay.email in Safari or Chrome.</li>
            <li>
              Safari: File → Add to Dock. Chrome: install icon in the address bar, or ⋮ → Save and
              share → Install Replay.
            </li>
            <li>Replay opens in its own window from your Dock or Launchpad.</li>
          </ol>
          <Button asChild size="lg" variant="outline" className="mt-6 w-full">
            <a href="/downloads/replay-macos.webloc" download>
              <Download aria-hidden="true" /> Mac shortcut (.webloc)
            </a>
          </Button>
        </article>

        <article className="feature-card glass-card rounded-3xl border p-7">
          <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
            <MonitorSmartphone />
          </IconChip>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight">Windows</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Install Replay v1.01 as a web app — no separate installer needed:
          </p>
          <ol className="mt-4 grid list-decimal gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Open replay.email in Edge or Chrome.</li>
            <li>
              Edge: ⋯ → Apps → Install Replay. Chrome: install icon in the address bar, or ⋮ → Save
              and share → Install Replay.
            </li>
            <li>Replay opens in its own window from Start or your taskbar.</li>
          </ol>
          <Button asChild size="lg" variant="outline" className="mt-6 w-full">
            <a href="/downloads/replay-windows.url" download>
              <Download aria-hidden="true" /> Windows shortcut (.url)
            </a>
          </Button>
        </article>
      </div>

      <CtaBand />
    </PublicPage>
  );
}
