import { useState } from "react";

import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.02em]",
        className,
      )}
    >
      <img
        src="/logo.png"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        decoding="async"
        ref={(img) => {
          if (img?.complete) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        className={cn("img-fade size-8 object-contain", loaded && "img-fade-loaded")}
      />
      Replay
    </span>
  );
}
