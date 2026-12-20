import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Ban, MailWarning, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DashIcon, SectionCard } from "@/components/dashboard-ui";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/suppressions")({
  head: () => ({
    meta: [{ title: "Suppressions — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: Page,
});

type Suppression = {
  id: string;
  address: string;
  reason: string;
  detail: string | null;
  created_at: string;
};

const REASONS: Record<string, string> = {
  permanent_bounce: "Hard bounce",
  complaint: "Complaint",
  manual: "Manual",
};

function Page() {
  const queryClient = useQueryClient();
  const {
    data: rows = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["suppressions"],
    queryFn: async () => {
      // Table ships outside generated types; RLS limits rows to the owner.
      const client = supabase as unknown as {
        from: (table: string) => {
          select: (cols: string) => {
            order: (
              col: string,
              opts: { ascending: boolean },
            ) => Promise<{ data: Suppression[] | null; error: unknown }>;
          };
        };
      };
      const { data, error } = await client
        .from("suppressions")
        .select("id, address, reason, detail, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const client = supabase as unknown as {
        from: (table: string) => {
          delete: () => { eq: (col: string, value: string) => Promise<{ error: unknown }> };
        };
      };
      const { error } = await client.from("suppressions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Suppression removed — this address can be mailed again");
      void queryClient.invalidateQueries({ queryKey: ["suppressions"] });
    },
    onError: () => toast.error("Could not remove the suppression"),
  });

  return (
    <>
      <PageHeader
        icon={Ban}
        eyebrow="Sending"
        title="Suppressions"
        description="Hard bounces and complaints are suppressed automatically and checked before every send, so bad addresses are never mailed again."
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <SectionCard title="Automatic protection" icon={ShieldCheck}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Permanent bounces and spam complaints land here from delivery events. Removing a row
            is the only way to mail that address again — do it only when you know the address is
            valid and consenting.
          </p>
        </SectionCard>
        <SectionCard title="Before you send" icon={MailWarning}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Replay checks recipients against this list before accepting a send and rejects
            suppressed addresses with a clear error, protecting your domain reputation.
          </p>
        </SectionCard>
      </div>
      {isPending ? (
        <LoadingSkeleton label="suppressions" />
      ) : isError ? (
        <QueryError label="suppressions" onRetry={() => void refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No suppressed addresses" icon={ShieldCheck}>
          Nothing has hard-bounced or complained yet. New suppressions will appear here
          automatically.
        </EmptyState>
      ) : (
        <div className="dash-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Address</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Suppressed</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <DashIcon icon={Ban} tone="destructive" className="size-8 rounded-lg [&_svg]:size-4" />
                      <span className="min-w-0">
                        <span className="block truncate font-mono text-xs font-medium">
                          {row.address}
                        </span>
                        {row.detail ? (
                          <span className="block max-w-md truncate text-xs text-muted-foreground">
                            {row.detail}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="destructive">{REASONS[row.reason] ?? row.reason}</Badge>
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {format(new Date(row.created_at), "d MMM yyyy, HH:mm")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove suppression for ${row.address}`}
                      loading={deleteMutation.isPending && deleteMutation.variables === row.id}
                      onClick={() => deleteMutation.mutate(row.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
