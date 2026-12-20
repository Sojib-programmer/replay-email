import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Globe, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/code-block";
import { CodeRow, DashIcon, SectionCard, StatusBadge } from "@/components/dashboard-ui";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { addDomain, domainSetup, verifyDomain } from "@/lib/dashboard.functions";
import { domainNameSchema, verificationRecord } from "@/lib/email-api";

export const Route = createFileRoute("/_authenticated/domains")({
  head: () => ({
    meta: [{ title: "Domains — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: DomainsPage,
});

function DomainsPage() {
  const queryClient = useQueryClient();
  const add = useServerFn(addDomain);
  const verify = useServerFn(verifyDomain);
  const setupFn = useServerFn(domainSetup);
  const [name, setName] = useState("");
  type Setup = Awaited<ReturnType<typeof setupFn>>;
  const [setups, setSetups] = useState<Record<string, Setup>>({});
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["domains"] });

  const {
    data: domains = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["domains"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("domains")
        .select("id, name, status, verification_token, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (domain: string) => add({ data: { name: domain } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      setName("");
      if (result.setup) setSetups((s) => ({ ...s, [result.id]: result.setup! }));
      refresh();
    },
    onError: () => toast.error("Could not add the domain"),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => verify({ data: { id } }),
    onSuccess: (result) => {
      if (result.verified) toast.success("Domain verified");
      else
        toast.error(
          ("error" in result && result.error) ||
            "Record not found yet. DNS changes can take a while to appear.",
        );
      refresh();
    },
    onError: () => toast.error("Could not check the domain"),
  });

  const setupMutation = useMutation({
    mutationFn: (id: string) => setupFn({ data: { id } }),
    onSuccess: (result, id) => {
      setSetups((s) => ({ ...s, [id]: result }));
      if (result.unlocked) toast.success("Sending setup complete");
      else if (result.error) toast.error(result.error);
      else toast.message(`Waiting on ${result.missing ?? "DNS"} — publish the records below.`);
    },
    onError: () => toast.error("Could not check sending setup"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("domains").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not remove the domain"),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = domainNameSchema.safeParse(name);
    if (!parsed.success)
      return void toast.error(parsed.error.issues[0]?.message ?? "Invalid domain");
    addMutation.mutate(parsed.data);
  }

  return (
    <>
      <PageHeader
        icon={Globe}
        eyebrow="Sending"
        title="Domains"
        description="You can only send from domains you have proven you control."
      />
      <SectionCard
        title="Add a sending domain"
        description="Use a subdomain such as tx.example.com so root mail stays untouched."
        icon={Plus}
        className="mb-6"
      >
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
          <Input
            aria-label="Domain name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="tx.example.com"
            autoComplete="off"
            spellCheck={false}
            className="max-w-sm flex-1 font-mono"
          />
          <Button type="submit" disabled={!name.trim()} loading={addMutation.isPending}>
            <Plus aria-hidden="true" />
            Add domain
          </Button>
        </form>
      </SectionCard>
      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <QueryError label="domains" onRetry={() => void refetch()} />
      ) : domains.length === 0 ? (
        <EmptyState title="No domains yet" icon={Globe}>
          Add the domain you want in your From address, then publish the DNS record we give you.
        </EmptyState>
      ) : (
        <ul className="grid gap-4">
          {domains.map((domain) => {
            const record = verificationRecord(domain.name, domain.verification_token);
            const verified = domain.status === "verified";
            return (
              <li
                key={domain.id}
                data-testid="domain-card"
                className="dash-card dash-card-hover p-5 sm:p-6"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <DashIcon icon={verified ? ShieldCheck : Globe} tone={verified ? "success" : "warning"} className="size-9 rounded-lg" />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-sm font-semibold">{domain.name}</span>
                      <span className="mt-1 block"><StatusBadge status={verified ? "verified" : "pending"} /></span>
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {verified ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={verifyMutation.isPending}
                        loading={verifyMutation.isPending && verifyMutation.variables === domain.id}
                        onClick={() => verifyMutation.mutate(domain.id)}
                      >
                        {verifyMutation.isPending && verifyMutation.variables === domain.id
                          ? "Checking…"
                          : "Verify"}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      
                      disabled={setupMutation.isPending}
                      loading={setupMutation.isPending && setupMutation.variables === domain.id}
                      onClick={() => setupMutation.mutate(domain.id)}
                    >
                      Check sending setup
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${domain.name}`}
                      loading={deleteMutation.isPending && deleteMutation.variables === domain.id}
                      onClick={() => deleteMutation.mutate(domain.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                {verified ? null : (
                  <div className="mt-4 grid gap-2 text-sm">
                    <p className="text-muted-foreground">
                      Add this TXT record at your DNS provider, then press Verify.
                    </p>
                    {[
                      { label: "Name", value: record.host },
                      { label: "Value", value: record.value },
                    ].map((row) => (
                      <CodeRow
                        key={row.label}
                        label={row.label}
                        value={row.value}
                        action={<CopyButton value={row.value} label={`Copy ${row.label.toLowerCase()}`} />}
                      />
                    ))}
                  </div>
                )}
                {setups[domain.id] ? (
                  <div className="mt-4 grid gap-3 text-sm">
                    <div className="flex flex-wrap gap-2" aria-label="Sending setup status">
                      {(
                        [
                          ["Ownership", setups[domain.id]!.ownership],
                          ["DKIM", setups[domain.id]!.dkim],
                          ["MAIL FROM", setups[domain.id]!.mailFrom],
                        ] as const
                      ).map(([label, ok]) => (
                        <Badge key={label} variant={ok ? "success" : "warning"}>
                          {label}: {ok ? "verified" : "pending"}
                        </Badge>
                      ))}
                      <Badge variant={setups[domain.id]!.unlocked ? "success" : "warning"}>
                        {setups[domain.id]!.unlocked ? "Sending unlocked" : "Sending locked"}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {setups[domain.id]!.automation
                        ? "Publish every record below at your DNS provider, then press Check sending setup again. DNS can take a while to appear."
                        : "Automatic SES setup is not enabled yet; publish the ownership record and our team completes DKIM and MAIL FROM onboarding."}
                    </p>
                    {setups[domain.id]!.error ? (
                      <p role="alert" className="text-destructive">
                        {setups[domain.id]!.error}
                      </p>
                    ) : null}
                    {setups[domain.id]!.errorDetail &&
                    setups[domain.id]!.errorDetail !== setups[domain.id]!.error ? (
                      <p className="font-mono text-xs break-all text-muted-foreground">
                        {setups[domain.id]!.errorDetail}
                      </p>
                    ) : null}
                    <div className="grid gap-2">
                      {setups[domain.id]!.records.map((r) => (
                        <CodeRow
                          key={`${r.type}-${r.name}-${r.purpose}`}
                          label={`${r.type}${r.priority ? ` ${r.priority}` : ""}`}
                          value={`${r.name} → ${r.value}`}
                          action={<CopyButton value={r.value} label={`Copy ${r.purpose} value`} />}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
