import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Premium corporate icon chip: navy→indigo gradient, white icon, ring + shadow. */
export function IconChip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "icon-chip inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-white [&_svg]:size-5",
        className,
      )}
    >
      {children}
    </span>
  );
}
