import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { KeyRound, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/code-block";
import { DashIcon } from "@/components/dashboard-ui";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { createApiKey } from "@/lib/dashboard.functions";

export const Route = createFileRoute("/_authenticated/api-keys")({
  validateSearch: (search: Record<string, unknown>) => ({
    create: search["create"] === "first" ? ("first" as const) : undefined,
  }),
  head: () => ({
    meta: [{ title: "API keys — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: ApiKeysPage,
});

function ApiKeysPage() {
  const queryClient = useQueryClient();
  const create = useServerFn(createApiKey);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const { create: createParam } = Route.useSearch();
  // One-click first key from Overview: open the create dialog prefilled.
  // Never auto-mint silently — the user confirms and copies the shown-once key.
  useEffect(() => {
    if (createParam === "first") {
      setName((n) => n || "First key");
      setDialogOpen(true);
    }
  }, [createParam]);

  const {
    data: keys = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["api-keys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("api_keys")
        .select("id, name, key_prefix, created_at, last_used_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (keyName: string) => create({ data: { name: keyName } }),
    onSuccess: (result) => {
      setNewKey(result.key);
      setName("");
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: () => toast.error("Could not create the API key"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("api_keys").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("API key deleted");
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: () => toast.error("Could not delete the API key"),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) createMutation.mutate(name.trim());
  }

  function closeDialog(next: boolean) {
    setDialogOpen(next);
    if (!next) setNewKey(null);
  }

  return (
    <>
      <PageHeader
        icon={KeyRound}
        eyebrow="Sending"
        title="API keys"
        description="Keys authenticate requests to the API. A deleted key stops working immediately."
        action={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus aria-hidden="true" />
            Create API key
          </Button>
        }
      />
      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <QueryError label="API keys" onRetry={() => void refetch()} />
      ) : keys.length === 0 ? (
        <EmptyState title="No API keys yet" icon={KeyRound}>Create a key to start calling the API.</EmptyState>
      ) : (
        <div className="dash-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((key) => (
                <TableRow key={key.id}>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <DashIcon icon={KeyRound} className="size-8 rounded-lg [&_svg]:size-4" />
                      <span className="font-semibold tracking-[-0.01em]">{key.name}</span>
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {key.key_prefix}…
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {format(new Date(key.created_at), "d MMM yyyy")}
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {key.last_used_at
                      ? format(new Date(key.last_used_at), "d MMM yyyy, HH:mm")
                      : "Never"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${key.name}`}
                      loading={deleteMutation.isPending && deleteMutation.variables === key.id}
                      onClick={() => deleteMutation.mutate(key.id)}
                    >
                      <Trash2 />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={closeDialog}>
        <DialogContent>
          {newKey ? (
            <>
              <DialogHeader>
                <DialogTitle>Copy your API key</DialogTitle>
                <DialogDescription className="flex gap-2">
                  <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
                  This is the only time the full key is shown. Store it somewhere safe — never in
                  chat or source code.
                </DialogDescription>
              </DialogHeader>
              <div className="dash-code-row grid-cols-[minmax(0,1fr)_auto] pl-3">
                <code
                  data-testid="new-api-key"
                  className="min-w-0 flex-1 font-mono text-xs break-all"
                >
                  {newKey}
                </code>
                <CopyButton value={newKey} label="Copy API key" />
              </div>
              <DialogFooter>
                <Button onClick={() => closeDialog(false)}>Done</Button>
              </DialogFooter>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-4">
              <DialogHeader>
                <DialogTitle>Create API key</DialogTitle>
                <DialogDescription>Name it after where it will be used.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Label htmlFor="key-name">Name</Label>
                <Input
                  id="key-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Production"
                  maxLength={60}
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={!name.trim()} loading={createMutation.isPending}>
                  {createMutation.isPending ? "Creating…" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
