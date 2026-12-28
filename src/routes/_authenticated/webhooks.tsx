import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { formatDistanceToNow } from "date-fns";
import { Plus, RefreshCw, Trash2, Webhook } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/code-block";
import { CodeRow, DashIcon, SectionCard } from "@/components/dashboard-ui";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  confirmWebhook,
  createWebhook,
  resendWebhookChallenge,
  rotateWebhookSecret,
} from "@/lib/dashboard.functions";
import { WEBHOOK_EVENTS, webhookUrlSchema, type WebhookEvent } from "@/lib/email-api";

export const Route = createFileRoute("/_authenticated/webhooks")({
  head: () => ({
    meta: [{ title: "Webhooks — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: WebhooksPage,
});

function deliveryLabel(status: number | null) {
  if (status === null) return "No deliveries yet";
  if (status === 0) return "Last delivery: unreachable";
  return `Last delivery: ${status}`;
}

function WebhooksPage() {
  const queryClient = useQueryClient();
  const create = useServerFn(createWebhook);
  const rotate = useServerFn(rotateWebhookSecret);
  const [shownSecret, setShownSecret] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<WebhookEvent[]>([...WEBHOOK_EVENTS]);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["webhooks"] });

  const {
    data: hooks = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["webhooks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("webhooks")
        .select("id, url, events, last_delivery_status, last_delivery_at, verified_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (input: { url: string; events: WebhookEvent[] }) => create({ data: input }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      if (result.challengeError) toast.error(result.challengeError);
      setUrl("");
      setShownSecret(result.secret);
      refresh();
    },
    onError: () => toast.error("Could not add the webhook"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("webhooks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not remove the webhook"),
  });

  const rotateMutation = useMutation({
    mutationFn: (id: string) => rotate({ data: { id } }),
    onSuccess: (result) => setShownSecret(result.secret),
    onError: () => toast.error("Could not rotate the secret"),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = webhookUrlSchema.safeParse(url);
    if (!parsed.success) return void toast.error(parsed.error.issues[0]?.message ?? "Invalid URL");
    if (events.length === 0) return void toast.error("Select at least one event");
    createMutation.mutate({ url: parsed.data, events });
  }

  return (
    <>
      <PageHeader
        icon={Webhook}
        eyebrow="Sending"
        title="Webhooks"
        description="Replay posts signed events to your endpoint for the states you select."
      />
      {shownSecret ? (
        <SectionCard title="Signing secret — shown once" description="Copy it now. It will not be shown again; rotate to replace it." icon={Webhook} className="mb-6">
          <CodeRow label="Secret" value={shownSecret} action={<CopyButton value={shownSecret} label="Copy signing secret" />} />
        </SectionCard>
      ) : null}
      <SectionCard title="Add an endpoint" description="Choose the signed events Replay should post to your server." icon={Plus} className="mb-6">
      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <Input
          aria-label="Endpoint URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/webhooks/replay"
          className="max-w-xl flex-1 font-mono"
        />
        <Button type="submit" disabled={!url.trim()} loading={createMutation.isPending}>
          <Plus aria-hidden="true" />
          Add webhook
        </Button>
        <fieldset className="flex w-full flex-wrap gap-x-4 gap-y-2">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">Events</legend>
          {WEBHOOK_EVENTS.map((event) => (
            <label key={event} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 font-mono text-xs transition-colors has-checked:border-primary/40 has-checked:bg-primary/[0.06]">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={events.includes(event)}
                onChange={(e) =>
                  setEvents((prev) =>
                    e.target.checked ? [...prev, event] : prev.filter((x) => x !== event),
                  )
                }
              />
              {event}
            </label>
          ))}
        </fieldset>
      </form>
      </SectionCard>
      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <QueryError label="webhooks" onRetry={() => void refetch()} />
      ) : hooks.length === 0 ? (
        <EmptyState title="No webhooks yet" icon={Webhook}>Add an https endpoint to receive events.</EmptyState>
      ) : (
        <ul className="grid gap-4">
          {hooks.map((hook) => (
            <li key={hook.id} data-testid="webhook-card" className="dash-card dash-card-hover p-5 sm:p-6">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <span className="flex min-w-0 items-center gap-3">
                  <DashIcon icon={Webhook} className="size-9 rounded-lg" />
                  <span className="truncate font-mono text-sm font-medium">{hook.url}</span>
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove webhook ${hook.url}`}
                  loading={deleteMutation.isPending && deleteMutation.variables === hook.id}
                  onClick={() => deleteMutation.mutate(hook.id)}
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {hook.events.map((event) => (
                  <Badge key={event} variant="secondary" className="font-mono">
                    {event}
                  </Badge>
                ))}
                <span>
                  {deliveryLabel(hook.last_delivery_status)}
                  {hook.last_delivery_at
                    ? `, ${formatDistanceToNow(new Date(hook.last_delivery_at), { addSuffix: true })}`
                    : ""}
                </span>
              </div>
              {hook.verified_at ? null : <ConfirmEndpoint id={hook.id} onChange={refresh} />}
              <div className="mt-4 flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Signing secret hidden. Rotate to replace it; the old secret stops working at once.</span>
                <Button variant="outline" size="sm" loading={rotateMutation.isPending && rotateMutation.variables === hook.id} onClick={() => rotateMutation.mutate(hook.id)}>
                  <RefreshCw aria-hidden="true" /> Rotate secret
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Shown until the endpoint proves it wants the events. */
function ConfirmEndpoint({ id, onChange }: { id: string; onChange: () => void }) {
  const confirm = useServerFn(confirmWebhook);
  const resend = useServerFn(resendWebhookChallenge);
  const [code, setCode] = useState("");

  const confirmMutation = useMutation({
    mutationFn: () => confirm({ data: { id, code: code.trim() } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      toast.success("Endpoint confirmed. Events will be sent from now on.");
      onChange();
    },
    onError: () => toast.error("Could not confirm the endpoint"),
  });
  const resendMutation = useMutation({
    mutationFn: () => resend({ data: { id } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      if (result.verified) {
        toast.success("Endpoint confirmed. Events will be sent from now on.");
        onChange();
      } else toast.success("Code sent to your endpoint.");
    },
    onError: () => toast.error("Could not send the code"),
  });

  return (
    <form
      className="mt-4 rounded-lg border border-primary/40 bg-primary/[0.06] p-4"
      onSubmit={(event) => {
        event.preventDefault();
        confirmMutation.mutate();
      }}
    >
      <p className="text-sm font-medium">Confirm this endpoint</p>
      <p className="mt-1 text-xs text-muted-foreground">
        No events are sent until you do. We posted a one-time code to this address. Find the
        &ldquo;challenge&rdquo; value in its request log and paste it here within an hour.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Input
          aria-label="Confirmation code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code"
          autoComplete="off"
          className="min-w-0 max-w-sm flex-1 font-mono"
        />
        <Button type="submit" disabled={!code.trim()} loading={confirmMutation.isPending}>
          Confirm
        </Button>
        <Button
          type="button"
          variant="outline"
          loading={resendMutation.isPending}
          onClick={() => resendMutation.mutate()}
        >
          Resend code
        </Button>
      </div>
    </form>
  );
}
