import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  PenLine,
  Send,
} from "lucide-react";

import { DashIcon, SectionCard, StatusBadge } from "@/components/dashboard-ui";
import { DryRunTester } from "@/components/dry-run-tester";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { deliveryStatus } from "@/lib/dashboard.functions";

export const Route = createFileRoute("/_authenticated/overview")({
  head: () => ({
    meta: [{ title: "Overview — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  const {
    data: emails = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["emails"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emails")
        .select("id, to_addresses, subject, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const { data: delivery } = useQuery({
    queryKey: ["delivery-status"],
    queryFn: () => deliveryStatus(),
  });
  const { data: verifiedDomains = [] } = useQuery({
    queryKey: ["verified-domains"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("domains")
        .select("id, name")
        .eq("status", "verified");
      if (error) throw error;
      return data;
    },
  });
  const { data: apiKeys = [] } = useQuery({
    queryKey: ["api-keys"],
    queryFn: async () => {
      const { data, error } = await supabase.from("api_keys").select("id");
      if (error) throw error;
      return data;
    },
  });
  const by = (...statuses: string[]) =>
    emails.filter((e) => statuses.includes(e.status)).length;
  const stats = [
    { label: "Accepted", hint: "Latest 100", value: emails.length, icon: Inbox, tone: "primary" as const },
    { label: "Delivered", hint: "Confirmed events", value: by("delivered"), icon: CheckCircle2, tone: "success" as const },
    { label: "Sent / queued", hint: "In flight", value: by("sent", "queued"), icon: Send, tone: "primary" as const },
    {
      label: "Needs attention",
      hint: "Failed, bounced, complained",
      value: by("failed", "bounced", "complained"),
      icon: AlertTriangle,
      tone: "destructive" as const,
    },
  ];
  const steps = [
    { to: "/domains", search: undefined, done: verifiedDomains.length > 0, label: "Verify a sending domain", body: verifiedDomains.length > 0 ? `${verifiedDomains.length} verified — sending unlocked for those domains.` : "Prove you control the From domain.", icon: Globe },
    { to: "/api-keys", search: apiKeys.length === 0 ? { create: "first" as const } : undefined, done: apiKeys.length > 0, label: apiKeys.length === 0 ? "Create your first API key" : "Create an API key", body: apiKeys.length > 0 ? `${apiKeys.length} key${apiKeys.length === 1 ? "" : "s"} created.` : "One click, shown once — copy it somewhere safe.", icon: KeyRound },
    { to: "/emails", search: undefined, done: emails.length > 0, label: "Send a test or compose", body: emails.length > 0 ? "First send recorded — check its delivery state." : "Check delivery from Email activity.", icon: PenLine },
    { to: "/docs", search: undefined, done: emails.length > 0, label: "Read the quickstart", body: "Send with the API in a few lines.", icon: BookOpen },
  ] as const;
  const setupDone = steps.slice(0, 3).filter((step) => step.done).length;
  const nextStep = steps.find((step) => !step.done);

  return (
    <>
      <PageHeader
        icon={LayoutDashboard}
        eyebrow="Workspace"
        title="Overview"
        description="Counts from your latest 100 accepted emails — no estimates, only recorded states."
      />
      {delivery && !delivery.configured ? (
        <div
          role="status"
          className="mb-6 flex gap-3 rounded-2xl border border-warning/30 bg-warning/[0.07] px-4 py-3.5 text-sm"
        >
          <DashIcon icon={Clock} tone="warning" className="size-9 rounded-lg" />
          <p className="leading-relaxed">
            <span className="font-semibold">Sending setup:</span>{" "}
            <span className="text-muted-foreground">
              No delivery engine is configured yet (Amazon SES or Postal). See the self-hosting
              guide.
            </span>
          </p>
        </div>
      ) : null}
      {isPending ? (
        <LoadingSkeleton label="overview" />
      ) : isError ? (
        <QueryError label="overview" onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="dash-card dash-card-hover p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{s.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{s.hint}</p>
                  </div>
                  <DashIcon icon={s.icon} tone={s.tone} />
                </div>
                <p className="dash-num mt-4 text-4xl font-semibold">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <SectionCard
              title="Recent activity"
              description="Your eight most recent accepted messages."
              icon={Inbox}
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/emails">
                    View all
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              }
              className="p-0 sm:p-0 [&>div:first-child]:px-5 [&>div:first-child]:pt-5 sm:[&>div:first-child]:px-6 sm:[&>div:first-child]:pt-6"
            >
              {emails.length === 0 ? (
                <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                  <EmptyState title="No emails yet">
                    Create an API key, verify a domain, then follow the{" "}
                    <Link to="/docs" className="font-medium text-primary underline-offset-4 hover:underline">
                      quickstart
                    </Link>
                    .
                  </EmptyState>
                </div>
              ) : (
                <ul className="divide-y divide-border border-t border-border">
                  {emails.slice(0, 8).map((e) => (
                    <li key={e.id}>
                      <Link
                        to="/emails/$id"
                        params={{ id: e.id }}
                        className="flex min-h-14 items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-primary/[0.035] focus-visible:bg-primary/[0.05] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none sm:px-6"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{e.subject}</span>
                          <span className="block truncate font-mono text-xs text-muted-foreground">
                            {e.to_addresses[0]}
                          </span>
                        </span>
                        <StatusBadge status={e.status} />
                        <span className="hidden text-xs whitespace-nowrap text-muted-foreground sm:block">
                          {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                        </span>
                        <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Getting started"
              description={nextStep ? `Next: ${nextStep.label}. ${setupDone} of 3 setup steps done.` : "Setup complete — domain, key and first send are done."}
              icon={CheckCircle2}
            >
              <div className="mb-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={setupDone} aria-valuemin={0} aria-valuemax={3} aria-label="Setup progress">
                <div className="h-full bg-primary transition-all" style={{ width: `${(setupDone / 3) * 100}%` }} />
              </div>
              <ol className="grid gap-1">
                {steps.map((step, i) => (
                  <li key={step.to}>
                    <Link
                      to={step.to}
                      search={step.search ?? {}}
                      className="group flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-primary/[0.05] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step.done ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}`}>
                        {step.done ? <CheckCircle2 aria-label="Done" className="size-4" /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold tracking-[-0.01em]">
                          {step.label}
                        </span>
                        <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                          {step.body}
                        </span>
                      </span>
                      <step.icon
                        aria-hidden="true"
                        strokeWidth={1.8}
                        className="mt-1 size-[18px] shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </SectionCard>
          </div>
          <DryRunTester verifiedDomains={verifiedDomains.map((d) => d.name)} />
        </>
      )}
    </>
  );
}
