import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

import { IconChip } from "@/components/icon-chip";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function LoadingSkeleton({ label = "content" }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={`Loading ${label}`} className="grid gap-3">
      <span className="sr-only">Loading {label}…</span>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-16 animate-pulse rounded-lg border bg-muted/60"
        />
      ))}
    </div>
  );
}

export function QueryError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/40 bg-destructive/10 px-6 py-8 text-center"
    >
      <p className="font-medium">Could not load {label}.</p>
      <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
        This is a loading error, not an empty account. Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
      >
        Retry
      </button>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-card px-6 py-12 text-center">
      <IconChip className="mx-auto mb-3 size-12 rounded-2xl [&_svg]:size-6">
        <Inbox />
      </IconChip>
      <p className="font-medium">{title}</p>
      {children ? (
        <div className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}
