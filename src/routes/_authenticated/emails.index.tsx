import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, Mail, PenLine, Search, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useWebMCP } from "use-webmcp-tool";

import { NativeSelect, StatusBadge } from "@/components/dashboard-ui";
import { TemplatePicker } from "@/components/template-picker";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { FailureDiagnosis } from "@/components/failure-diagnosis";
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
import { FROM_LOCAL_PARTS, composeEmailSchema, type FromLocalPart } from "@/lib/email-api";
import { useSelectedDomain } from "@/lib/selected-domain";
import { placeholderBlockMessage, unreplacedPlaceholders } from "@/lib/template-compose";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";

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
        .select("id, from_address, to_addresses, subject, html, text_body, status, error, created_at")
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
  const statuses = [...new Set(emails.map((e) => e.status))];
  function changeFilters(next: { query?: string; status?: string }) {
    if (next.query !== undefined && typeof next.query !== "string")
      throw new Error("query must be text.");
    if (next.status !== undefined && next.status !== "all" && !statuses.includes(next.status))
      throw new Error(`Unknown status; expected one of: ${["all", ...statuses].join(", ")}.`);
    if (next.query !== undefined) setQuery(next.query);
    if (next.status !== undefined) setStatus(next.status);
  }
  function requireEmails() {
    if (isPending) throw new Error("Emails are still loading; try again.");
    if (isError) throw new Error("Emails could not be loaded.");
  }
  useWebMCP({
    name: "list_shown_emails",
    description:
      "List the emails currently shown in Email activity (from the latest 100), respecting the active search and status filter.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool("list_shown_emails", () => {
        if (isPending) return "Emails are still loading.";
        requireEmails();
        if (visible.length === 0) return "No emails shown.";
        return visible
          .map(
            (e) =>
              `${e.id} | ${e.status} | ${e.created_at} | to ${e.to_addresses.join(", ")} | ${e.subject}`,
          )
          .join("\n");
      }),
  });
  useWebMCP({
    name: "filter_emails",
    description:
      "Change which emails are shown in Email activity by search text, delivery status, or both. Omitted filters stay as they are.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Text to find in the recipient, sender or subject. Empty text clears it.",
        },
        status: { type: "string", description: "A status shown in the list, or all." },
      },
      additionalProperties: false,
    },
    annotations: { untrustedContentHint: true },
    execute: (args: { query?: string; status?: string }) =>
      runWebMCPTool("filter_emails", () => {
        requireEmails();
        changeFilters(args);
        return "Filters updated. Use list_shown_emails to read the result.";
      }),
  });
  useWebMCP({
    name: "open_email",
    description: "Open the detail panel for one email currently shown in Email activity.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Email id from list_shown_emails." } },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: { untrustedContentHint: true },
    execute: ({ id }: { id: string }) =>
      runWebMCPTool("open_email", () => {
        requireEmails();
        const email = visible.find((e) => e.id === id);
        if (!email) throw new Error("That email is not in the current view.");
        setOpenId(email.id);
        return `Opened "${email.subject}" (${email.status}).${email.error ? ` Error: ${email.error}` : ""}`;
      }),
  });
  const { data: verifiedDomains = [], isPending: domainsPending } = useQuery({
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
  const [selectedDomainId, setDomainId] = useSelectedDomain(verifiedDomains);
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
  const [fromLocal, setFromLocal] = useState<FromLocalPart>("hello");
  const [compose, setCompose] = useState({ to: "", subject: "", text: "" });
  const [composeError, setComposeError] = useState("");
  const composeSend = useMutation({
    mutationFn: () =>
      sendComposeEmail({
        data: {
          ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
          fromLocal,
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
    const placeholders = unreplacedPlaceholders(compose.subject, compose.text);
    if (placeholders.length > 0)
      return void setComposeError(placeholderBlockMessage(placeholders));
    const parsed = composeEmailSchema.safeParse({
      ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
      fromLocal,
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
        icon={Mail}
        eyebrow="Workspace"
        title="Email activity"
        description="Developer audit log: latest 100 emails accepted by the API. Mailbox is the webmail for people. Select a message for detail."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              value={selectedDomainId}
              onChange={(e) => setDomainId(e.target.value)}
              aria-label="Verified sending domain for test email"
              disabled={verifiedDomains.length === 0 || testSend.isPending}
              className="max-w-64 font-mono text-xs"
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
            </NativeSelect>
            <Button
              disabled={testSend.isPending || verifiedDomains.length === 0}
              title={verifiedDomains.length === 0 ? "Verify a sending domain first" : undefined}
              onClick={() => testSend.mutate()}
            >
              <Send aria-hidden />
              {testSend.isPending ? "Sending…" : "Send test"}
            </Button>
            <Button variant="secondary" onClick={() => setComposeOpen(true)}>
              <PenLine aria-hidden />
              Compose
            </Button>
          </div>
        }
      />
      {!domainsPending && verifiedDomains.length === 0 ? (
        <div role="status" className="mb-6 rounded-2xl border border-warning/30 bg-warning/[0.07] px-4 py-3.5 text-sm leading-relaxed">
          <span className="font-semibold">Send test needs a verified domain.</span>{" "}
          <span className="text-muted-foreground">
            Replay never sends from an unverified domain.{" "}
            <Link to="/domains" className="font-medium text-primary underline-offset-4 hover:underline">Connect your domain</Link>{" "}
            — the guided wizard takes a few minutes — or validate a payload with the dry-run tester on Overview while DNS propagates.
          </span>
        </div>
      ) : null}
      {delivery && !delivery.configured ? (
        <div className="mb-6 rounded-2xl border border-warning/30 bg-warning/[0.07] px-4 py-3.5 text-sm leading-relaxed">
          <span className="font-semibold">Sending setup:</span>{" "}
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
        <EmptyState title="No emails yet" icon={Mail}>
          Create an API key, verify a domain, then follow the{" "}
          <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
            quickstart
          </Link>{" "}
          to send your first email.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="relative w-full min-w-0 flex-1 sm:w-auto sm:min-w-56">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => changeFilters({ query: e.target.value })}
                placeholder="Search recipient, sender or subject"
                aria-label="Search emails"
                className="pl-10"
              />
            </span>
            <NativeSelect
              value={status}
              onChange={(e) => changeFilters({ status: e.target.value })}
              aria-label="Filter by status"
              className="capitalize"
            >
              <option value="all">All statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s}
                </option>
              ))}
            </NativeSelect>
          </div>
          {visible.length === 0 ? (
            <EmptyState title="No matching emails" icon={Search}>
              Try a different search or status filter.
            </EmptyState>
          ) : (
            <div className="dash-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>To</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Sent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((email) => (
                    <TableRow
                      key={email.id}
                      className="cursor-pointer"
                      onClick={() => setOpenId(email.id)}
                    >
                      <TableCell className="max-w-32 truncate font-mono text-xs sm:max-w-56">
                        {email.to_addresses[0]}
                        {email.to_addresses.length > 1 ? ` +${email.to_addresses.length - 1}` : ""}
                      </TableCell>
                      <TableCell className="max-w-72">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setOpenId(email.id);
                          }}
                          className="block max-w-full truncate text-left font-medium hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {email.subject}
                        </button>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={email.status} />
                      </TableCell>
                      <TableCell className="hidden text-right text-xs whitespace-nowrap text-muted-foreground sm:table-cell">
                        <span className="inline-flex items-center gap-2">
                          {formatDistanceToNow(new Date(email.created_at), { addSuffix: true })}
                          <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground" />
                        </span>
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
              <Label htmlFor="compose-from-local">From</Label>
              <div className="flex items-center gap-2">
                <NativeSelect
                  id="compose-from-local"
                  aria-label="From address name"
                  value={fromLocal}
                  onChange={(e) => setFromLocal(e.target.value as FromLocalPart)}
                  disabled={verifiedDomains.length === 0 || composeSend.isPending}
                  className="font-mono text-xs"
                >
                  {FROM_LOCAL_PARTS.map((local) => (
                    <option key={local} value={local}>
                      {local}
                    </option>
                  ))}
                </NativeSelect>
                <span aria-hidden="true" className="text-muted-foreground">@</span>
                <NativeSelect
                  id="compose-from"
                  aria-label="From verified domain"
                  value={selectedDomainId}
                  onChange={(e) => setDomainId(e.target.value)}
                  disabled={verifiedDomains.length === 0 || composeSend.isPending}
                  wrapperClassName="flex w-full" className="font-mono text-xs"
                >
                  {verifiedDomains.length === 0 ? (
                    <option value="">No verified domain</option>
                  ) : (
                    verifiedDomains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))
                  )}
                </NativeSelect>
              </div>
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
            <TemplatePicker
              disabled={composeSend.isPending}
              onLoad={(loaded) => {
                setCompose((c) => ({ ...c, subject: loaded.subject, text: loaded.text }));
                setComposeError("");
              }}
            />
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
              <div className="px-4 empty:hidden">
                <FailureDiagnosis emailId={open.id} status={open.status} error={open.error} />
              </div>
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
                    className="h-96 w-full rounded-xl border bg-white"
                  />
                ) : (
                  <pre className="rounded-xl border bg-muted/50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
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
