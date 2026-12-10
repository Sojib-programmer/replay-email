import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-2 font-display text-lg font-semibold", className)}
    >
      <img
        src="/logo.png"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        decoding="async"
        className="size-8 rounded-lg object-cover"
      />
      Replay<span className="text-primary">.email</span>
    </span>
  );
}
