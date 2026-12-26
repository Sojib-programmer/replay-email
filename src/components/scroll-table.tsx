import type { ReactNode } from "react";
import { MoveHorizontal } from "lucide-react";

/**
 * Wide table on a narrow screen: keep the scroll inside the card and make
 * it discoverable — a "swipe" hint plus a right-edge fade below `sm`.
 * The fade is pointer-events-none so it never blocks the scroll or taps.
 */
export function ScrollTable({
  children,
  className = "",
  hint = "Swipe to see the full table",
}: {
  children: ReactNode;
  className?: string;
  hint?: string;
}) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground sm:hidden">
        <MoveHorizontal aria-hidden="true" className="size-3.5" />
        {hint}
      </p>
      <div className="relative">
        <div className={`overflow-x-auto ${className}`}>{children}</div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-2xl bg-gradient-to-l from-background/80 to-transparent sm:hidden"
        />
      </div>
    </div>
  );
}
