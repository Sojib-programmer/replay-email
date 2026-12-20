import { useId, type ComponentType, type ReactNode, type SelectHTMLAttributes } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock,
  Inbox,
  Loader2,
  Send,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Shared signed-in product primitives. One icon size/stroke, one card,
 *  one status language across overview/emails/domains/keys/webhooks/
 *  suppressions/billing/settings/compose. */

export function DashIcon({
  icon: Icon,
  tone = "primary",
  className,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: "primary" | "success" | "warning" | "destructive" | "neutral";
  className?: string;
}) {
  const tones = {
    primary: "bg-primary/10 text-primary ring-primary/15",
    success: "bg-success/10 text-success ring-success/20",
    warning: "bg-warning/10 text-warning ring-warning/25",
    destructive: "bg-destructive/10 text-destructive ring-destructive/20",
    neutral: "bg-muted text-muted-foreground ring-border",
  } as const;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset [&_svg]:size-[18px]",
        tones[tone],
        className,
      )}
    >
      <Icon strokeWidth={1.8} />
    </span>
  );
}

export function SectionCard({
  title,
  description,
  icon,
  action,
  children,
  className,
  labelledBy,
}: {
  title?: string;
  description?: string;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  const autoId = useId();
  const headingId = labelledBy ?? (title ? autoId : undefined);
  return (
    <section aria-labelledby={headingId} className={cn("dash-card p-5 sm:p-6", className)}>
      {title ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {icon ? <DashIcon icon={icon} /> : null}
            <div className="min-w-0">
              <h2 id={headingId} className="text-base font-semibold tracking-tight">
                {title}
              </h2>
              {description ? (
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const STATUS: Record<
  string,
  { variant: "success" | "warning" | "info" | "destructive" | "neutral"; icon: typeof Send }
> = {
  delivered: { variant: "success", icon: CheckCircle2 },
  sent: { variant: "info", icon: Send },
  queued: { variant: "warning", icon: Clock },
  accepted: { variant: "info", icon: Inbox },
  failed: { variant: "destructive", icon: AlertTriangle },
  bounced: { variant: "destructive", icon: Ban },
  complained: { variant: "destructive", icon: AlertTriangle },
  verified: { variant: "success", icon: CheckCircle2 },
  pending: { variant: "warning", icon: Loader2 },
  active: { variant: "success", icon: CheckCircle2 },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const key = status.toLowerCase();
  const conf = STATUS[key] ?? { variant: "neutral" as const, icon: CircleDashed };
  const Icon = conf.icon;
  return (
    <Badge variant={conf.variant} className="capitalize">
      <Icon aria-hidden="true" />
      {label ?? status}
    </Badge>
  );
}

export function NativeSelect({
  className,
  wrapperClassName,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  return (
    <span className={cn("relative inline-flex min-w-0", wrapperClassName)}>
      <select
        className={cn(
          "h-11 w-full min-w-0 appearance-none truncate rounded-lg border border-input bg-card pr-9 pl-3 text-sm shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  );
}

export function CodeRow({
  label,
  value,
  action,
  className,
}: {
  label: string;
  value: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("dash-code-row grid-cols-[minmax(4.5rem,auto)_minmax(0,1fr)_auto]", className)}>
      <span className="dash-eyebrow">{label}</span>
      <code className="min-w-0 py-2 font-mono text-xs break-all text-foreground/90">{value}</code>
      {action}
    </div>
  );
}
