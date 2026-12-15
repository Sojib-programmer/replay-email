import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { PenLine, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { deliveryStatus, sendComposeEmail, sendTestEmail } from "@/lib/dashboard.functions";
import { composeEmailSchema } from "@/lib/email-api";

export const Route = createFileRoute("/_authenticated/emails/")({
  head: () => ({
    meta: [{ title: "Email activity — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: EmailsPage,
});

function EmailsPage() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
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
        .select("id, from_address, to_addresses, subject, html, text_body, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const open = emails.find((e) => e.id === openId);
  const visible = emails.filter(
    (e) =>
      (status === "all" || e.status === status) &&
      (query === "" ||
        e.subject.toLowerCase().includes(query.toLowerCase()) ||
        e.to_addresses.join(" ").toLowerCase().includes(query.toLowerCase()) ||
        e.from_address.toLowerCase().includes(query.toLowerCase())),
  );
  const { data: verifiedDomains = [] } = useQuery({
    queryKey: ["verified-domains"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("domains")
        .select("id, name")
        .eq("status", "verified")
        .order("verified_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [domainId, setDomainId] = useState("");
  const selectedDomainId = domainId || verifiedDomains[0]?.id || "";
  const queryClient = useQueryClient();
  const testSend = useMutation({
    mutationFn: () =>
      sendTestEmail({ data: selectedDomainId ? { domainId: selectedDomainId } : {} }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      toast.success(`Test email ${result.status} to ${result.to}`);
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
    },
    onError: () => toast.error("Could not send the test email"),
  });
  const { data: delivery } = useQuery({
    queryKey: ["delivery-status"],
    queryFn: () => deliveryStatus(),
  });
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState({ to: "", subject: "", text: "" });
  const [composeError, setComposeError] = useState("");
  const composeSend = useMutation({
    mutationFn: () =>
      sendComposeEmail({
        data: {
          ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
          to: compose.to,
          subject: compose.subject,
          text: compose.text,
        },
      }),
    onSuccess: (result) => {
      if (!result.ok) return void setComposeError(result.error);
      toast.success(`Email ${result.status} to ${result.to.join(", ")}`);
      setCompose({ to: "", subject: "", text: "" });
      setComposeError("");
      setComposeOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
    },
    onError: () => setComposeError("Could not send the email. Try again."),
  });
  function submitCompose() {
    const parsed = composeEmailSchema.safeParse({
      ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
      ...compose,
    });
    if (!parsed.success)
      return void setComposeError(parsed.error.issues[0]?.message ?? "Check the form");
    setComposeError("");
    composeSend.mutate();
  }

  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState({ to: "", subject: "", text: "" });
  const [composeError, setComposeError] = useState("");
  const composeSend = useMutation({
    mutationFn: () =>
      sendComposeEmail({
        data: {
          ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
          to: compose.to,
          subject: compose.subject,
          text: compose.text,
        },
      }),
    onSuccess: (result) => {
      if (!result.ok) return void setComposeError(result.error);
      toast.success(`Email ${result.status} to ${result.to.join(", ")}`);
      setCompose({ to: "", subject: "", text: "" });
      setComposeError("");
      setComposeOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
    },
    onError: () => setComposeError("Could not send the email. Try again."),
  });
  function submitCompose() {
    const parsed = composeEmailSchema.safeParse({
      ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
      ...compose,
    });
    if (!parsed.success)
      return void setComposeError(parsed.error.issues[0]?.message ?? "Check the form");
    setComposeError("");
    composeSend.mutate();
  }

  return (
    <>
      <PageHeader
        title="Email activity"
        description="The latest 100 emails accepted by the API. Select a message for detail."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDomainId}
              onChange={(e) => setDomainId(e.target.value)}
              aria-label="Verified sending domain for test email"
              disabled={verifiedDomains.length === 0 || testSend.isPending}
              className="min-h-11 max-w-56 rounded-md border bg-card px-2 text-sm"
            >
              {verifiedDomains.length === 0 ? (
                <option value="">No verified domain</option>
              ) : (
                verifiedDomains.map((d) => (
                  <option key={d.id} value={d.id}>
                    hello@{d.name}
                  </option>
                ))
              )}
            </select>
            <Button
              className="min-h-11"
              disabled={testSend.isPending}
              onClick={() => testSend.mutate()}
            >
              <Send aria-hidden />
              {testSend.isPending ? "Sending…" : "Send test"}
            </Button>
            <Button className="min-h-11" variant="secondary" onClick={() => setComposeOpen(true)}>
              <PenLine aria-hidden />
              Compose
            </Button>
          </div>
        }
      />
      {delivery && !delivery.configured ? (
        <div className="mb-6 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
          <span className="font-medium text-warning">Sending setup:</span>{" "}
          <span className="text-muted-foreground">
            No delivery engine is configured yet (Amazon SES or Postal); messages queue safely until
            sending is configured.
          </span>
        </div>
      ) : null}
      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <QueryError label="emails" onRetry={() => void refetch()} />
      ) : emails.length === 0 ? (
        <EmptyState title="No emails yet">
          Create an API key, verify a domain, then follow the{" "}
          <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
            quickstart
          </Link>{" "}
          to send your first email.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search recipient, sender or subject"
              aria-label="Search emails"
              className="h-9 min-w-56 flex-1 rounded-md border bg-card px-3 text-sm"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
              className="h-9 rounded-md border bg-card px-2 text-sm capitalize"
            >
              <option value="all">All statuses</option>
              {[...new Set(emails.map((e) => e.status))].map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s}
                </option>
              ))}
            </select>
          </div>
          {visible.length === 0 ? (
            <EmptyState title="No matching emails">
              Try a different search or status filter.
            </EmptyState>
          ) : (
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>To</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((email) => (
                    <TableRow
                      key={email.id}
                      className="cursor-pointer"
                      onClick={() => setOpenId(email.id)}
                    >
                      <TableCell className="max-w-56 truncate font-mono text-xs">
                        {email.to_addresses[0]}
                        {email.to_addresses.length > 1 ? ` +${email.to_addresses.length - 1}` : ""}
                      </TableCell>
                      <TableCell className="max-w-72 truncate">{email.subject}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {email.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs whitespace-nowrap text-muted-foreground">
                        {formatDistanceToNow(new Date(email.created_at), { addSuffix: true })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
      <Sheet open={composeOpen} onOpenChange={setComposeOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Compose email</SheetTitle>
            <SheetDescription>
              Send plain text from your verified domain. Trial cap, suppressions and rate limits
              apply as for API sends.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-4 px-4 pb-6">
            <div className="grid gap-2">
              <Label htmlFor="compose-from">From</Label>
              <select
                id="compose-from"
                value={selectedDomainId}
                onChange={(e) => setDomainId(e.target.value)}
                disabled={verifiedDomains.length === 0 || composeSend.isPending}
                className="min-h-11 rounded-md border bg-card px-2 text-sm"
              >
                {verifiedDomains.length === 0 ? (
                  <option value="">No verified domain</option>
                ) : (
                  verifiedDomains.map((d) => (
                    <option key={d.id} value={d.id}>
                      hello@{d.name}
                    </option>
                  ))
                )}
              </select>
              {verifiedDomains.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Verify a domain under{" "}
                  <Link to="/domains" className="text-primary underline-offset-4 hover:underline">
                    Domains
                  </Link>{" "}
                  first.
                </p>
              ) : null}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="compose-to">To</Label>
              <Input
                id="compose-to"
                type="text"
                inputMode="email"
                autoComplete="email"
                placeholder="person@example.com"
                value={compose.to}
                onChange={(e) => setCompose({ ...compose, to: e.target.value })}
                aria-describedby="compose-to-hint"
              />
              <p id="compose-to-hint" className="text-xs text-muted-foreground">
                Separate multiple recipients with commas (max 50).
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="compose-subject">Subject</Label>
              <Input
                id="compose-subject"
                value={compose.subject}
                onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
                maxLength={998}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="compose-text">Message</Label>
              <Textarea
                id="compose-text"
                rows={10}
                value={compose.text}
                onChange={(e) => setCompose({ ...compose, text: e.target.value })}
              />
            </div>
            {composeError ? (
              <p role="alert" className="text-sm text-destructive">
                {composeError}
              </p>
            ) : null}
            <Button
              className="min-h-11"
              disabled={verifiedDomains.length === 0 || composeSend.isPending}
              onClick={submitCompose}
            >
              <Send aria-hidden />
              {composeSend.isPending ? "Sending…" : "Send email"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={Boolean(open)} onOpenChange={(next) => !next && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {open ? (
            <>
              <SheetHeader>
                <SheetTitle>{open.subject}</SheetTitle>
                <SheetDescription className="font-mono text-xs">{open.id}</SheetDescription>
              </SheetHeader>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 px-4 text-sm">
                <dt className="text-muted-foreground">From</dt>
                <dd className="break-words">{open.from_address}</dd>
                <dt className="text-muted-foreground">To</dt>
                <dd className="break-words">{open.to_addresses.join(", ")}</dd>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="capitalize">{open.status}</dd>
              </dl>
              <div className="px-4">
                <Link
                  to="/emails/$id"
                  params={{ id: open.id }}
                  className="text-sm text-primary underline-offset-4 hover:underline"
                >
                  Open message detail
                </Link>
              </div>
              <div className="px-4 pb-6">
                {open.html ? (
                  // Customer HTML is untrusted: an empty sandbox blocks scripts, forms and navigation.
                  <iframe
                    title="Email preview"
                    sandbox=""
                    srcDoc={open.html}
                    className="h-96 w-full rounded-md border bg-white"
                  />
                ) : (
                  <pre className="rounded-md border bg-card p-4 font-mono text-xs whitespace-pre-wrap">
                    {open.text_body}
                  </pre>
                )}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
