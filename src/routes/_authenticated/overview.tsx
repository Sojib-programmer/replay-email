import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { AlertTriangle, Clock, Inbox, Send } from "lucide-react";

import { IconChip } from "@/components/icon-chip";

import { EmptyState, PageHeader, QueryError } from "@/components/page-header";
import { PlannedBadge } from "@/components/public-layout";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { deliveryStatus } from "@/lib/dashboard.functions";

export const Route = createFileRoute("/_authenticated/overview")({
  head: () => ({ meta: [{ title: "Overview — Replay" }, { name: "robots", content: "noindex" }] }),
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
  const by = (s: string) => emails.filter((e) => e.status === s).length;
  const stats = [
    { label: "Accepted (latest 100)", value: emails.length, icon: <Inbox /> },
    { label: "Queued", value: by("queued"), icon: <Clock /> },
    { label: "Sent", value: by("sent"), icon: <Send /> },
    { label: "Failed / bounced", value: by("failed") + by("bounced"), icon: <AlertTriangle /> },
  ];
  return (
    <>
      <PageHeader
        title="Overview"
        description="Real counts from your latest 100 accepted emails. No sample data."
      />
      {delivery && !delivery.configured ? (
        <div className="mb-6 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <span className="font-medium">Delivery is not connected yet.</span>{" "}
          <span className="text-muted-foreground">
            Mail is stored and queued until the Postal server is connected.
          </span>
        </div>
      ) : null}
      {isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : isError ? (
        <QueryError label="overview" onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border bg-card p-5 shadow-[0_1px_2px_rgba(16,27,56,0.04)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <IconChip className="size-9 rounded-lg [&_svg]:size-4">{s.icon}</IconChip>
                </div>
                <p className="mt-1 text-3xl font-semibold">{s.value}</p>
              </div>
            ))}
          </div>
          <section className="mt-8 rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">System health</h2>
              <PlannedBadge />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Queue depth, delivery-engine health and bounce/complaint rates will appear here once
              delivery events flow. Nothing is estimated or sampled.
            </p>
          </section>
          <section className="mt-8">
            <h2 className="mb-3 font-semibold">Recent activity</h2>
            {emails.length === 0 ? (
              <EmptyState title="No emails yet">
                Create an API key, verify a domain, then follow the{" "}
                <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
                  quickstart
                </Link>
                .
              </EmptyState>
            ) : (
              <ul className="divide-y rounded-xl border bg-card">
                {emails.slice(0, 8).map((e) => (
                  <li key={e.id}>
                    <Link
                      to="/emails/$id"
                      params={{ id: e.id }}
                      className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-accent/50"
                    >
                      <span className="min-w-0 flex-1 truncate">{e.subject}</span>
                      <span className="hidden max-w-48 truncate font-mono text-xs text-muted-foreground sm:block">
                        {e.to_addresses[0]}
                      </span>
                      <Badge variant="secondary" className="capitalize">
                        {e.status}
                      </Badge>
                      <span className="text-xs whitespace-nowrap text-muted-foreground">
                        {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
