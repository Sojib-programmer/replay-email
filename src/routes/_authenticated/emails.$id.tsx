import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { ArrowLeft, CheckCircle2, CircleDashed, Mail } from "lucide-react";

import { SectionCard, StatusBadge } from "@/components/dashboard-ui";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { FailureDiagnosis } from "@/components/failure-diagnosis";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/emails/$id")({
  head: () => ({
    meta: [{ title: "Message — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  const {
    data: email,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["email", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emails")
        .select("id, from_address, to_addresses, subject, html, text_body, status, error, created_at")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (isPending) return <LoadingSkeleton label="message" />;
  if (isError) return <QueryError label="message" onRetry={() => void refetch()} />;
  if (!email)
    return (
      <EmptyState title="Message not found" icon={Mail}>
        It may belong to another account.{" "}
        <Link to="/emails" className="text-primary underline-offset-4 hover:underline">
          Back to email activity
        </Link>
      </EmptyState>
    );
  const timeline = [
    { label: "Accepted by API", at: email.created_at, done: true },
    { label: `Status: ${email.status}`, at: email.created_at, done: true },
    { label: "Delivered / bounced / complained events", at: null, done: false },
  ];
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/emails">
          <ArrowLeft aria-hidden="true" />
          Email activity
        </Link>
      </Button>
      <PageHeader icon={Mail} eyebrow="Message" title={email.subject} description={`Message ${email.id}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-6">
          <SectionCard title="Message" icon={Mail}>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">From</dt>
              <dd className="break-words">{email.from_address}</dd>
              <dt className="text-muted-foreground">To</dt>
              <dd className="break-words">{email.to_addresses.join(", ")}</dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <StatusBadge status={email.status} />
              </dd>
              <dt className="text-muted-foreground">Accepted</dt>
              <dd>{new Date(email.created_at).toLocaleString()}</dd>
            </dl>
          </SectionCard>
          <FailureDiagnosis emailId={email.id} status={email.status} error={email.error} />
          <SectionCard title="Payload preview" description="Customer HTML renders in an empty sandbox: no scripts, forms or navigation.">
            <div>
              {email.html ? (
                <iframe
                  title="Email preview"
                  sandbox=""
                  srcDoc={email.html}
                  className="h-80 w-full rounded-xl border bg-white"
                />
              ) : (
                <pre className="rounded-xl border bg-muted/50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                  {email.text_body}
                </pre>
              )}
            </div>
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium">Raw payload</summary>
              <pre className="mt-2 overflow-x-auto rounded-xl border bg-muted/50 p-4 font-mono text-xs leading-relaxed">
                {JSON.stringify(
                  {
                    from: email.from_address,
                    to: email.to_addresses,
                    subject: email.subject,
                    status: email.status,
                  },
                  null,
                  2,
                )}
              </pre>
            </details>
          </SectionCard>
        </div>
        <aside className="grid content-start gap-6">
          <SectionCard title="Event timeline" description="Only recorded events are shown.">
            <ol className="grid gap-4 text-sm">
              {timeline.map((t) => (
                <li key={t.label} className="flex gap-2.5">
                  {t.done ? (
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  ) : (
                    <CircleDashed aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span>
                    <span className="block">{t.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {t.at ? new Date(t.at).toLocaleString() : "No event recorded yet"}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </SectionCard>
        </aside>
      </div>
    </>
  );
}
