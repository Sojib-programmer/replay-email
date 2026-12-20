import type { ComponentType, ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCcw } from "lucide-react";

import { DashIcon } from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";

export function PageHeader({
  title,
  description,
  action,
  icon,
  eyebrow,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4 sm:mb-8">
      <div className="flex min-w-0 items-start gap-3.5">
        {icon ? <DashIcon icon={icon} className="mt-0.5 hidden sm:inline-flex" /> : null}
        <div className="min-w-0">
          {eyebrow ? <p className="dash-eyebrow mb-1">{eyebrow}</p> : null}
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-[1.75rem] sm:leading-9">
            {title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function LoadingSkeleton({ label = "content" }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={`Loading ${label}`} className="grid gap-3">
      <span className="sr-only">Loading {label}…</span>
      <div aria-hidden="true" className="skeleton-shimmer h-24 rounded-2xl border" />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="skeleton-shimmer h-16 rounded-2xl border"
          style={{ opacity: 1 - i * 0.18 }}
        />
      ))}
    </div>
  );
}

export function QueryError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="dash-card border-destructive/30 bg-destructive/[0.04] px-6 py-10 text-center"
    >
      <DashIcon icon={AlertTriangle} tone="destructive" className="mx-auto mb-3 size-12 rounded-2xl" />
      <p className="font-semibold tracking-tight">Could not load {label}</p>
      <p className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
        This is a loading error, not an empty account. Check your connection and try again.
      </p>
      <Button variant="outline" onClick={onRetry} className="mt-5">
        <RotateCcw aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  icon = Inbox,
  action,
}: {
  title: string;
  children?: ReactNode;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
  action?: ReactNode;
}) {
  return (
    <div className="dash-card border-dashed px-6 py-12 text-center">
      <DashIcon icon={icon} tone="neutral" className="mx-auto mb-3 size-12 rounded-2xl [&_svg]:size-5" />
      <p className="font-semibold tracking-tight">{title}</p>
      {children ? (
        <div className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {children}
        </div>
      ) : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}
