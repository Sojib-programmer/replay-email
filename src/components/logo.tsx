import { useState } from "react";

import { cn } from "@/lib/utils";

/** Official REPLAY wordmark: black, transparent background (no envelope icon,
 * no duplicate text). Height scales with the surrounding font size. */
export function Logo({ className }: { className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span className={cn("inline-flex items-center text-lg", className)}>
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
