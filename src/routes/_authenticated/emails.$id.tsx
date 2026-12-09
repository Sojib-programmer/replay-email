import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { EmptyState, PageHeader, QueryError } from "@/components/page-header";
import { PlannedBadge } from "@/components/public-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/emails/$id")({
  head: () => ({ meta: [{ title: "Message — Replay" }, { name: "robots", content: "noindex" }] }),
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
        .select("id, from_address, to_addresses, subject, html, text_body, status, created_at")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (isPending) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (isError) return <QueryError label="message" onRetry={() => void refetch()} />;
  if (!email)
    return (
      <EmptyState title="Message not found">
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
      <PageHeader title={email.subject} description={`Message ${email.id}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-6">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="font-semibold">Message</h2>
            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">From</dt>
              <dd className="break-words">{email.from_address}</dd>
              <dt className="text-muted-foreground">To</dt>
              <dd className="break-words">{email.to_addresses.join(", ")}</dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <Badge variant="secondary" className="capitalize">
                  {email.status}
                </Badge>
              </dd>
              <dt className="text-muted-foreground">Accepted</dt>
              <dd>{new Date(email.created_at).toLocaleString()}</dd>
            </dl>
          </section>
          <section className="rounded-xl border bg-card p-5">
            <h2 className="font-semibold">Payload preview</h2>
            <div className="mt-3">
              {email.html ? (
                <iframe
                  title="Email preview"
                  sandbox=""
                  srcDoc={email.html}
                  className="h-80 w-full rounded-md border bg-white"
                />
              ) : (
                <pre className="rounded-md border bg-muted p-4 font-mono text-xs whitespace-pre-wrap">
                  {email.text_body}
                </pre>
              )}
            </div>
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium">Raw payload</summary>
              <pre className="mt-2 overflow-x-auto rounded-md border bg-muted p-4 font-mono text-xs">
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
          </section>
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Headers & SMTP transcript</h2>
              <PlannedBadge />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Full headers and the SMTP transcript will appear here once delivery events are
              recorded.
            </p>
          </section>
        </div>
        <aside className="grid content-start gap-6">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="font-semibold">Event timeline</h2>
            <ol className="mt-3 grid gap-3 text-sm">
              {timeline.map((t) => (
                <li key={t.label} className="flex gap-2.5">
                  <span
                    aria-hidden
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${t.done ? "bg-primary" : "bg-border"}`}
                  />
                  <span>
                    <span className="block">{t.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {t.at ? new Date(t.at).toLocaleString() : "Planned — no event recorded yet"}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Retry / replay</h2>
              <PlannedBadge />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Replaying this stored message is planned. The action stays disabled until the backend
              supports it safely.
            </p>
            <Button disabled className="mt-4 w-full">
              Replay message (planned)
            </Button>
          </section>
        </aside>
      </div>
    </>
  );
}
