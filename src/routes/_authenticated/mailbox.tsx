import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import {
  FilePen,
  Inbox,
  PenLine,
  Reply,
  Search,
  Send,
  ShieldAlert,
  Star,
  Trash2,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { NativeSelect } from "@/components/dashboard-ui";
import { TemplatePicker } from "@/components/template-picker";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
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
import { supabase } from "@/integrations/supabase/client";
import {
  deleteMailboxDraft,
  saveMailboxDraft,
  sendMailboxEmail,
  updateMailboxMessage,
} from "@/lib/dashboard.functions";
import {
  foldThread,
  groupThreads,
  INBOUND_BANNER,
  RECEIVING_MX,
  RECEIVING_SETUP,
  shouldShowInboundBanner,
  inFolder,
  matchesSearch,
  replySubject,
  type MailboxFolder,
  type MailboxMessage,
} from "@/lib/mailbox";
import { FROM_LOCAL_PARTS, type FromLocalPart } from "@/lib/email-api";
import { useSelectedDomain } from "@/lib/selected-domain";
import { placeholderBlockMessage, unreplacedPlaceholders } from "@/lib/template-compose";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/mailbox")({
  head: () => ({ meta: [{ title: "Mailbox — Replay" }, { name: "robots", content: "noindex" }] }),
  component: MailboxPage,
});

type Draft = {
  id: string;
  from_local: string | null;
  from_domain: string | null;
  to_address: string;
  subject: string;
  body: string;
  in_reply_to: string | null;
  updated_at: string;
};

const FOLDERS: { id: MailboxFolder; label: string; icon: typeof Inbox }[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "sent", label: "Sent", icon: Send },
  { id: "drafts", label: "Drafts", icon: FilePen },
  { id: "starred", label: "Starred", icon: Star },
  { id: "spam", label: "Spam", icon: ShieldAlert },
  { id: "trash", label: "Trash", icon: Trash2 },
];

const untyped = supabase as unknown as {
  from: (t: string) => {
    select: (c: string) => {
      order: (c: string, o: object) => {
        limit: (n: number) => Promise<{ data: unknown[] | null; error: Error | null }>;
      };
    };
  };
};

function MailboxPage() {
  const queryClient = useQueryClient();
  const [folder, setFolder] = useState<MailboxFolder>("inbox");
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState<{
    draftId?: string;
    to: string;
    subject: string;
    body: string;
    inReplyTo?: string;
  }>({ to: "", subject: "", body: "" });
  const [fromLocal, setFromLocal] = useState<FromLocalPart>("hello");
  const [composeError, setComposeError] = useState<string | null>(null);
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
  const [selectedDomainId, setDomainId] = useSelectedDomain(verifiedDomains);
  const [expandedThread, setExpandedThread] = useState<string | null>(null);

  const messagesQ = useQuery({
    queryKey: ["mailbox-messages"],
    queryFn: async () => {
      const { data, error } = await untyped
        .from("mailbox_messages")
        .select(
          "id, folder, thread_key, message_id, from_address, to_addresses, subject, body_text, snippet, is_read, is_starred, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as MailboxMessage[];
    },
  });
  const draftsQ = useQuery({
    queryKey: ["mailbox-drafts"],
    queryFn: async () => {
      const { data, error } = await untyped
        .from("mailbox_drafts")
        .select("id, from_local, from_domain, to_address, subject, body, in_reply_to, updated_at")
        .order("updated_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Draft[];
    },
  });
  const messages = useMemo(() => messagesQ.data ?? [], [messagesQ.data]);
  const drafts = draftsQ.data ?? [];
  const threads = useMemo(
    () => groupThreads(messages.filter((m) => inFolder(m, folder) && matchesSearch(m, query))),
    [messages, folder, query],
  );
  const open = threads.find((t) => t.key === openKey) ?? null;
  const openHeadingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (openKey) openHeadingRef.current?.focus();
  }, [openKey]);
  const count = (f: MailboxFolder) =>
    f === "drafts" ? drafts.length : messages.filter((m) => inFolder(m, f)).length;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["mailbox-messages"] });
    void queryClient.invalidateQueries({ queryKey: ["mailbox-drafts"] });
  };
  const update = useMutation({
    mutationFn: (v: { id: string; isRead?: boolean; isStarred?: boolean; folder?: "inbox" | "trash" | "spam" }) =>
      updateMailboxMessage({ data: v }),
    onSuccess: invalidate,
    onError: () => toast.error("Could not update message"),
  });
  const saveDraft = useMutation({
    mutationFn: () =>
      saveMailboxDraft({
        data: {
          ...(compose.draftId ? { id: compose.draftId } : {}),
          fromLocal,
          ...(verifiedDomains.find((d) => d.id === selectedDomainId)
            ? { fromDomain: verifiedDomains.find((d) => d.id === selectedDomainId)!.name }
            : {}),
          to: compose.to,
          subject: compose.subject,
          body: compose.body,
          ...(compose.inReplyTo ? { inReplyTo: compose.inReplyTo } : {}),
        },
      }),
    onSuccess: (r) => {
      if (!r.ok) {
        setComposeError(r.error);
        return void toast.error(r.error);
      }
      setComposeError(null);
      toast.success("Draft saved");
      setComposeOpen(false);
      invalidate();
    },
    onError: (e) => {
      const msg = e instanceof Error && e.message ? e.message : "Could not save draft";
      setComposeError(msg);
      toast.error(msg);
    },
  });
  const send = useMutation({
    mutationFn: () =>
      sendMailboxEmail({
        data: {
          ...(selectedDomainId ? { domainId: selectedDomainId } : {}),
          fromLocal,
          ...(compose.draftId ? { draftId: compose.draftId } : {}),
          to: compose.to,
          subject: compose.subject,
          body: compose.body,
          ...(compose.inReplyTo ? { inReplyTo: compose.inReplyTo } : {}),
        },
      }),
    onSuccess: (r) => {
      if (!r.ok) {
        setComposeError(r.error);
        return void toast.error(r.error);
      }
      setComposeError(null);
      toast.success(`Email ${r.status} from ${r.from}`);
      setCompose({ to: "", subject: "", body: "" });
      setComposeOpen(false);
      invalidate();
    },
    onError: (e) => {
      const msg =
        e instanceof Error && e.message
          ? `Could not send: ${e.message}`
          : "Could not send email. Check To, Subject and Message, then try again.";
      setComposeError(msg);
      toast.error(msg);
    },
  });
  const removeDraft = useMutation({
    mutationFn: (id: string) => deleteMailboxDraft({ data: { id } }),
    onSuccess: invalidate,
  });

  return (
    <>
      <PageHeader
        icon={Inbox}
        eyebrow="Workspace"
        title="Mailbox"
        description="Webmail for people: write, draft and read here. Email activity is the developer audit log. Free includes 1 mailbox, up to 150 sends a day."
        action={
          <Button
            onClick={() => {
              setCompose({ to: "", subject: "", body: "" });
              setComposeOpen(true);
            }}
          >
            <PenLine aria-hidden="true" /> Compose
          </Button>
        }
      />
      <ol className="dash-card mb-4 grid gap-3 p-4 text-sm sm:grid-cols-3 sm:p-5" aria-label="Getting started">
        <li><strong>1. Your domain</strong><span className="block text-muted-foreground">Add it under Domains. We show one simple record to copy.</span></li>
        <li><strong>2. Write and send</strong><span className="block text-muted-foreground">Tap Compose. Save a draft anytime, send when ready.</span></li>
        <li><strong>3. Receiving</strong><span className="block text-muted-foreground">We enable it per domain, then one MX record points replies into this inbox.</span></li>
      </ol>
      {shouldShowInboundBanner(messages) ? (
        <div role="status" className="mb-4 rounded-2xl border border-warning/30 bg-warning/[0.07] px-4 py-3.5 text-sm leading-relaxed">
          <span className="font-semibold">Outbound only.</span>{" "}
          <span className="text-muted-foreground">{INBOUND_BANNER}</span>
          <span className="mt-2 block text-muted-foreground">{RECEIVING_SETUP}</span>
          <code className="mt-2 block overflow-x-auto rounded-lg bg-background/60 px-3 py-2 font-mono text-xs">
            MX&nbsp;&nbsp;@&nbsp;&nbsp;{RECEIVING_MX.priority}&nbsp;&nbsp;{RECEIVING_MX.host}
          </code>
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[180px_minmax(0,1fr)]">
        <nav aria-label="Mailbox folders" className="-mx-1 flex snap-x gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:snap-none lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
          {FOLDERS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={folder === id ? "true" : undefined}
              onClick={() => {
                setFolder(id);
                setOpenKey(null);
              }}
              className={cn(
                "flex min-h-11 shrink-0 snap-start items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-primary/[0.06] hover:text-foreground",
                folder === id && "bg-primary/10 text-primary",
              )}
            >
              <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
              {label}
              <span className="ml-auto text-xs tabular-nums">
                <span aria-hidden="true">{count(id)}</span>
                <span className="sr-only">({count(id)} messages)</span>
              </span>
            </button>
          ))}
        </nav>
        <section className="dash-card min-w-0 p-4 sm:p-5">
          <div className="relative mb-4">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Search mail"
              placeholder="Search subject, sender, body…"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {messagesQ.isPending || draftsQ.isPending ? (
            <LoadingSkeleton label="mailbox" />
          ) : messagesQ.isError || draftsQ.isError ? (
            <QueryError
              label="mailbox"
              onRetry={() => {
                void messagesQ.refetch();
                void draftsQ.refetch();
              }}
            />
          ) : folder === "drafts" ? (
            drafts.length === 0 ? (
              <EmptyState title="No drafts">Compose a message and save it as a draft. Nothing is pre-filled.</EmptyState>
            ) : (
              <ul className="divide-y divide-border">
                {drafts.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-3">
                    <button
                      type="button"
                      className="min-h-11 min-w-0 flex-1 text-left"
                      onClick={() => {
                        setComposeError(null);
                        if (d.from_local && (FROM_LOCAL_PARTS as readonly string[]).includes(d.from_local))
                          setFromLocal(d.from_local as FromLocalPart);
                        const draftDomain = verifiedDomains.find((v) => v.name === d.from_domain);
                        if (draftDomain) setDomainId(draftDomain.id);
                        else if (d.from_domain)
                          setComposeError(
                            `Draft From domain ${d.from_domain} is no longer verified — choose a verified From domain before sending.`,
                          );
                        setCompose({
                          draftId: d.id,
                          to: d.to_address,
                          subject: d.subject,
                          body: d.body,
                          ...(d.in_reply_to ? { inReplyTo: d.in_reply_to } : {}),
                        });
                        setComposeOpen(true);
                      }}
                    >
                      <span className="block truncate text-sm font-semibold">
                        {d.subject || "(no subject)"}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {d.from_domain ? `From ${d.from_local ?? "hello"}@${d.from_domain} · ` : ""}
                        To {d.to_address || "—"} ·{" "}
                        {formatDistanceToNow(new Date(d.updated_at), { addSuffix: true })}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete draft ${d.subject || "(no subject)"}`}
                      onClick={() => removeDraft.mutate(d.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )
          ) : open ? (
            <article>
              <Button variant="ghost" size="sm" className="mb-3" onClick={() => setOpenKey(null)}>
                ← Back to {folder}
              </Button>
              <h2 ref={openHeadingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
                {open.subject}
              </h2>
              <div className="mt-4 grid gap-4">
                {foldThread(open.messages, expandedThread === open.key).visible.map((m, idx) => (
                  <Fragment key={m.id}>
                    {idx === 1 && foldThread(open.messages, expandedThread === open.key).hidden > 0 ? (
                      <button
                        type="button"
                        className="min-h-11 rounded-xl border border-dashed border-border px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
                        aria-expanded={expandedThread === open.key}
                        onClick={() => setExpandedThread(open.key)}
                      >
                        Show {foldThread(open.messages, expandedThread === open.key).hidden} earlier message{foldThread(open.messages, expandedThread === open.key).hidden === 1 ? "" : "s"} in this thread
                      </button>
                    ) : null}
                  <div className="rounded-xl border border-border p-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">{m.from_address}</span>
                      <span className="text-muted-foreground">
                        to {m.to_addresses.join(", ")} ·{" "}
                        {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                      </span>
                      <span className="ml-auto flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`${m.is_starred ? "Unstar" : "Star"} message from ${m.from_address}`}
                          aria-pressed={m.is_starred}
                          onClick={() => update.mutate({ id: m.id, isStarred: !m.is_starred })}
                        >
                          <Star
                            aria-hidden="true"
                            className={m.is_starred ? "fill-current text-warning" : ""}
                          />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Move message from ${m.from_address} to trash`}
                          onClick={() => update.mutate({ id: m.id, folder: "trash" })}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCompose({
                              to: m.from_address,
                              subject: replySubject(m.subject),
                              body: `\n\n— On ${new Date(m.created_at).toLocaleString()}, ${m.from_address} wrote:\n> ${m.body_text.replace(/\n/g, "\n> ")}`,
                              ...(m.message_id ? { inReplyTo: m.message_id } : {}),
                            });
                            setComposeOpen(true);
                          }}
                        >
                          <Reply aria-hidden="true" /> Reply
                        </Button>
                      </span>
                    </div>
                    <p className="mt-3 text-sm whitespace-pre-wrap">{m.body_text}</p>
                  </div>
                  </Fragment>
                ))}
              </div>
            </article>
          ) : threads.length === 0 ? (
            <EmptyState title={`No mail in ${folder}`}>{folder === "inbox" ? "No mail yet — receiving is not switched on for this mailbox (see banner above). You can already write, send and save drafts." : "Nothing here yet."}</EmptyState>
          ) : (
            <ul className="divide-y divide-border">
              {threads.map((t) => {
                const last = t.messages[t.messages.length - 1]!;
                return (
                  <li key={t.key}>
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-center gap-3 py-3 text-left"
                      onClick={() => {
                        setOpenKey(t.key);
                        t.messages
                          .filter((m) => !m.is_read)
                          .forEach((m) => update.mutate({ id: m.id, isRead: true }));
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          t.unread ? "bg-primary" : "bg-transparent",
                        )}
                      />
                      {t.unread ? <span className="sr-only">Unread:</span> : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {t.subject}
                          {t.messages.length > 1 ? ` (${t.messages.length})` : ""}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {last.from_address} · {last.snippet}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(t.latest), { addSuffix: true })}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <Sheet open={composeOpen} onOpenChange={setComposeOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Compose</SheetTitle>
            <SheetDescription>Choose hello, enquiry or support on your verified domain.</SheetDescription>
          </SheetHeader>
          <div className="grid gap-4 px-4 pb-6">
            <div className="grid gap-1.5">
              <Label htmlFor="mb-from-local">From</Label>
              <div className="flex items-center gap-2">
                <NativeSelect
                  id="mb-from-local"
                  aria-label="From address name"
                  value={fromLocal}
                  onChange={(e) => setFromLocal(e.target.value as FromLocalPart)}
                  disabled={verifiedDomains.length === 0 || send.isPending}
                  className="font-mono text-xs"
                >
                  {FROM_LOCAL_PARTS.map((local) => (
                    <option key={local} value={local}>{local}</option>
                  ))}
                </NativeSelect>
                <span aria-hidden="true" className="text-muted-foreground">@</span>
                <NativeSelect
                  id="mb-from-domain"
                  aria-label="From verified domain"
                  value={selectedDomainId}
                  onChange={(e) => setDomainId(e.target.value)}
                  disabled={verifiedDomains.length === 0 || send.isPending}
                  wrapperClassName="flex w-full"
                  className="font-mono text-xs"
                >
                  {verifiedDomains.length === 0 ? (
                    <option value="">No verified domain</option>
                  ) : (
                    verifiedDomains.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))
                  )}
                </NativeSelect>
              </div>
            </div>
            <TemplatePicker
              disabled={send.isPending}
              onLoad={(loaded) => {
                setCompose((c) => ({ ...c, subject: loaded.subject, body: loaded.text }));
                setComposeError(null);
              }}
            />
            <div className="grid gap-1.5">
              <Label htmlFor="mb-to">To</Label>
              <Input
                id="mb-to"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={compose.to}
                onChange={(e) => setCompose({ ...compose, to: e.target.value })}
                placeholder="name@example.com"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="mb-subject">Subject</Label>
              <Input
                id="mb-subject"
                value={compose.subject}
                onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="mb-body">Message</Label>
              <Textarea
                id="mb-body"
                rows={12}
                value={compose.body}
                onChange={(e) => setCompose({ ...compose, body: e.target.value })}
              />
            </div>
            {composeError ? (
              <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {composeError}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  if (!compose.to.trim() || !compose.subject.trim() || !compose.body.trim()) {
                    setComposeError("To, Subject and Message are all required before sending.");
                    return;
                  }
                  const placeholders = unreplacedPlaceholders(compose.subject, compose.body);
                  if (placeholders.length > 0) {
                    setComposeError(placeholderBlockMessage(placeholders));
                    return;
                  }
                  setComposeError(null);
                  send.mutate();
                }}
                disabled={send.isPending || verifiedDomains.length === 0}
              >
                <Send aria-hidden="true" /> Send
              </Button>
              <Button
                variant="outline"
                onClick={() => saveDraft.mutate()}
                disabled={saveDraft.isPending}
              >
                Save draft
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
