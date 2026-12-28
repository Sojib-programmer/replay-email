import { useState } from "react";

import { cn } from "@/lib/utils";

/** Official REPLAY lockup (Sojib, 28 Dec 2026): the unchanged black
 * transparent wordmark, with the backgroundless envelope + replay-arrow
 * icon beside it. Wordmark artwork is never redrawn; icon is decorative. */
export function Logo({ className }: { className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span className={cn("inline-flex items-center gap-[0.45em] text-lg", className)}>
      <img
        src="/logo-icon.svg"
        alt=""
        aria-hidden="true"
        width={64}
        height={64}
        decoding="async"
        className="h-[1.55em] w-[1.55em] shrink-0 object-contain"
      />
      <img
        src="/logo-wordmark-black.svg"
        alt="Replay"
        width={856}
        height={176}
        decoding="async"
        ref={(img) => {
          if (img?.complete) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        className={cn("img-fade h-[1.35em] w-auto object-contain", loaded && "img-fade-loaded")}
      />
    </span>
  );
}

/** The REPLAY wordmark inline inside a display heading (e.g. "Join REPLAY"),
 * so the brand name never renders in the heading font next to the logo.
 * Sized to the heading's cap height and baseline-aligned; alt text keeps
 * the heading reading "… Replay …" for screen readers and search. */
export function WordmarkInline({
  className,
  variant = "black",
}: {
  className?: string;
  variant?: "black" | "white";
}) {
  return (
    <img
      src={variant === "white" ? "/logo-wordmark-white.svg" : "/logo-wordmark-black.svg"}
      alt="Replay"
      width={856}
      height={176}
      decoding="async"
      className={cn(
        "inline-block h-[0.78em] w-auto translate-y-[0.03em] object-contain align-baseline",
        className,
      )}
    />
  );
}

/** Render a heading/button string with every "Replay" swapped for the
 * wordmark, so display wording is consistent sitewide (Sojib, 27 Dec 2026).
 * Body copy stays plain text — this is for headings and buttons only. */
export function BrandText({
  text,
  variant = "black",
}: {
  text: string;
  variant?: "black" | "white";
}) {
  const parts = text.split(/\bReplay\b/);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 ? <WordmarkInline variant={variant} /> : null}
        </span>
      ))}
    </>
  );
}
