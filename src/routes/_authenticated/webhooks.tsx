import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { formatDistanceToNow } from "date-fns";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/code-block";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { createWebhook } from "@/lib/dashboard.functions";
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
        .select("id, url, secret, events, last_delivery_status, last_delivery_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (input: { url: string; events: WebhookEvent[] }) => create({ data: input }),
    onSuccess: () => {
      setUrl("");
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
        title="Webhooks"
        description="Replay posts signed events to your endpoint for the states you select."
      />
      <form onSubmit={handleSubmit} className="mb-6 flex flex-wrap gap-2">
        <Input
          aria-label="Endpoint URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/webhooks/replay"
          className="max-w-md font-mono"
        />
        <Button type="submit" disabled={!url.trim()} loading={createMutation.isPending}>
          Add webhook
        </Button>
        <fieldset className="flex w-full flex-wrap gap-x-4 gap-y-2">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">Events</legend>
          {WEBHOOK_EVENTS.map((event) => (
            <label key={event} className="flex min-h-11 items-center gap-2 font-mono text-xs">
              <input
                type="checkbox"
                className="size-4"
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
      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <QueryError label="webhooks" onRetry={() => void refetch()} />
      ) : hooks.length === 0 ? (
        <EmptyState title="No webhooks yet">Add an https endpoint to receive events.</EmptyState>
      ) : (
        <ul className="grid gap-4">
          {hooks.map((hook) => (
            <li key={hook.id} data-testid="webhook-card" className="rounded-lg border bg-card p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <span className="truncate font-mono text-sm">{hook.url}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Remove webhook"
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
              <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border bg-background px-3 py-1.5">
                <span className="text-xs text-muted-foreground">Signing secret</span>
                <code className="truncate font-mono text-xs">{hook.secret.slice(0, 12)}…</code>
                <CopyButton value={hook.secret} label="Copy signing secret" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
