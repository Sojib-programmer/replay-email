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
import { webhookUrlSchema } from "@/lib/email-api";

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
    mutationFn: (endpoint: string) => create({ data: { url: endpoint } }),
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
    createMutation.mutate(parsed.data);
  }

  return (
    <>
      <PageHeader
        title="Webhooks"
        description="Replay posts a signed event to your endpoint when an email is queued."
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
