import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useWebMCP } from "use-webmcp-tool";

import { CopyButton } from "@/components/code-block";
import { ScrollTable } from "@/components/scroll-table";
import { DashIcon, NativeSelect, SectionCard, StatusBadge } from "@/components/dashboard-ui";
import { EmptyState, LoadingSkeleton, PageHeader, QueryError } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { addDomain, domainSetup, sendTestEmail, verifyDomain } from "@/lib/dashboard.functions";
import {
  REGISTRARS,
  connectionProgress,
  copyAllText,
  guessZone,
  isZoneOf,
  recordRows,
  registrarById,
  troubleshooting,
  zoneFileText,
  type ConnectionState,
} from "@/lib/domain-connect";
import { domainNameSchema, verificationRecord } from "@/lib/email-api";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";

export const Route = createFileRoute("/_authenticated/domains")({
  head: () => ({
    meta: [{ title: "Domains — Replay" }, { name: "robots", content: "noindex" }],
  }),
  component: DomainsPage,
});

const REGISTRAR_KEY = "replay-dns-registrar";

function DomainsPage() {
  const queryClient = useQueryClient();
  const add = useServerFn(addDomain);
  const verify = useServerFn(verifyDomain);
  const setupFn = useServerFn(domainSetup);
  const testFn = useServerFn(sendTestEmail);
  const [name, setName] = useState("");
  const [registrarId, setRegistrarId] = useState("other");
  const [zones, setZones] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  type Setup = Awaited<ReturnType<typeof setupFn>>;
  const [setups, setSetups] = useState<Record<string, Setup>>({});
  const [checkedAt, setCheckedAt] = useState<Record<string, Date>>({});
  const [checking, setChecking] = useState<Record<string, boolean>>({});
  const autoLoaded = useRef<Set<string>>(new Set());
  const registrar = registrarById(registrarId);
  const refresh = useCallback(
    () => void queryClient.invalidateQueries({ queryKey: ["domains"] }),
    [queryClient],
  );

  useEffect(() => {
    const saved = window.localStorage.getItem(REGISTRAR_KEY);
    if (saved) setRegistrarId(registrarById(saved).id);
  }, []);
  const pickRegistrar = (id: string) => {
    setRegistrarId(id);
    window.localStorage.setItem(REGISTRAR_KEY, id);
  };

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

  function connectionState(domain: { id: string; status: string }): ConnectionState {
    const setup = setups[domain.id];
    return {
      ownership: setup?.ownership ?? domain.status === "verified",
      dkim: setup?.dkim ?? false,
      mailFrom: setup?.mailFrom ?? false,
      unlocked: setup?.unlocked ?? false,
      checked: Boolean(setup),
    };
  }

  useWebMCP({
    name: "list_domains",
    description: "List the sending domains on this page with their setup progress and next step.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool("list_domains", () => {
        if (isPending) return "Domains are still loading.";
        if (isError) throw new Error("Domains could not be loaded.");
        if (domains.length === 0) return "No domains yet.";
        return domains
          .map((domain) => {
            const state = connectionState(domain);
            const { next } = connectionProgress(state);
            const detail = state.checked
              ? next
                ? `next: ${next.label}`
                : "setup complete"
              : "sending setup not checked yet on this page";
            return `${domain.name} | ownership ${state.ownership ? "verified" : "pending"} | ${detail}`;
          })
          .join("\n");
      }),
  });

  const check = useCallback(
    async (id: string, silent = false) => {
      setChecking((c) => ({ ...c, [id]: true }));
      try {
        const result = await setupFn({ data: { id } });
        setSetups((s) => ({ ...s, [id]: result }));
        setCheckedAt((c) => ({ ...c, [id]: new Date() }));
        if (!silent) {
          if (result.unlocked) toast.success("Sending unlocked — domain fully verified");
          else if (result.error) toast.error(result.error);
          else toast.message(`Waiting on ${result.missing ?? "DNS"} — publish the records below.`);
        }
        return result;
      } catch {
        if (!silent) toast.error("Could not check sending setup");
        return null;
      } finally {
        setChecking((c) => ({ ...c, [id]: false }));
      }
    },
    [setupFn],
  );

  // Expand the newest unfinished domain once, and load its full DNS set.
  useEffect(() => {
    const first = domains.find((d) => d.status !== "verified") ?? domains[0];
    if (first && autoLoaded.current.size === 0) {
      autoLoaded.current.add(first.id);
      setExpanded((e) => ({ ...e, [first.id]: true }));
      void check(first.id, true);
    }
  }, [domains, check]);

  // Auto-recheck expanded, unfinished domains every 30s while tab visible.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      for (const d of domains) {
        if (expanded[d.id] && setups[d.id] && !setups[d.id]!.unlocked && !checking[d.id])
          void check(d.id, true);
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [domains, expanded, setups, checking, check]);

  const addMutation = useMutation({
    mutationFn: (domain: string) => add({ data: { name: domain } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      setName("");
      setExpanded((e) => ({ ...e, [result.id]: true }));
      if (result.setup) {
        setSetups((s) => ({ ...s, [result.id]: result.setup! }));
        setCheckedAt((c) => ({ ...c, [result.id]: new Date() }));
      }
      toast.success("Domain added — publish the DNS records below");
      refresh();
    },
    onError: () => toast.error("Could not add the domain"),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => verify({ data: { id } }),
    onSuccess: (result, id) => {
      if ("setup" in result && result.setup) {
        setSetups((s) => ({ ...s, [id]: result.setup! }));
        setCheckedAt((c) => ({ ...c, [id]: new Date() }));
      }
      if (result.verified) toast.success("Ownership verified");
      else
        toast.error(
          ("error" in result && result.error) ||
            "Ownership record not found yet. DNS can take minutes to a few hours — we recheck automatically.",
        );
      refresh();
    },
    onError: () => toast.error("Could not check the domain"),
  });

  const testMutation = useMutation({
    mutationFn: (domainId: string) => testFn({ data: { domainId } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      toast.success(`Test email ${result.status} to ${result.to}`);
      void queryClient.invalidateQueries({ queryKey: ["emails"] });
    },
    onError: () => toast.error("Could not send the test email"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("domains").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDelete(null);
      toast.success("Domain removed");
      refresh();
    },
    onError: () => toast.error("Could not remove the domain"),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = domainNameSchema.safeParse(name.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, ""));
    if (!parsed.success)
      return void toast.error(parsed.error.issues[0]?.message ?? "Invalid domain");
    addMutation.mutate(parsed.data);
  }

  const downloadZone = (domain: string, text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${domain}-replay-dns.zone`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        icon={Globe}
        eyebrow="Sending"
        title="Domains"
        description="Connect a sending domain in five guided steps — any registrar, anywhere. You can only send from domains you have proven you control."
      />
      <SectionCard
        title="Connect a sending domain"
        description="Use a subdomain such as tx.example.com so your root mail (Google Workspace, Microsoft 365…) stays untouched."
        icon={Plus}
        className="mb-6"
      >
        <ol className="mb-5 grid gap-2 text-sm sm:grid-cols-5" aria-label="Connection steps">
          {["Add domain", "Choose DNS host", "Publish records", "Verify", "Send a test"].map(
            (label, i) => (
              <li key={label} className="flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ring-1 ring-primary/20 ring-inset">
                  {i + 1}
                </span>
                <span className="font-medium">{label}</span>
              </li>
            ),
          )}
        </ol>
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
          <label className="grid w-full min-w-0 flex-1 gap-1.5 text-sm font-medium sm:w-auto sm:min-w-56 sm:max-w-sm">
            Sending domain
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="tx.example.com"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="font-mono"
            />
          </label>
          <label className="grid w-full min-w-0 flex-1 gap-1.5 text-sm font-medium sm:w-auto sm:min-w-56 sm:max-w-xs">
            Where is DNS managed?
            <NativeSelect
              aria-label="DNS host or registrar"
              value={registrarId}
              onChange={(e) => pickRegistrar(e.target.value)}
            >
              {REGISTRARS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.region}
                </option>
              ))}
            </NativeSelect>
          </label>
          <Button type="submit" disabled={!name.trim()} loading={addMutation.isPending} className="min-h-11">
            <Plus aria-hidden="true" />
            Add domain
          </Button>
        </form>
        <p className="mt-3 text-sm text-muted-foreground">
          Records are formatted for {registrar.name} ({registrar.hostStyle === "full" ? "full host names" : "hosts relative to your root domain"}).
          Not sure who controls DNS? It is wherever your nameservers point — your registrar shows them.
        </p>
      </SectionCard>

      {isPending ? (
        <LoadingSkeleton />
      ) : isError ? (
        <QueryError label="domains" onRetry={() => void refetch()} />
      ) : domains.length === 0 ? (
        <EmptyState title="No domains yet" icon={Globe}>
          Add the domain you want in your From address above. Replay then shows the exact DNS
          records for your registrar — copy, publish, verify, send a test.
        </EmptyState>
      ) : (
        <ul className="grid gap-4">
          {domains.map((domain) => {
            const setup = setups[domain.id];
            const verified = domain.status === "verified";
            const state = connectionState(domain);
            const progress = connectionProgress(state);
            const zone = zones[domain.id] ?? guessZone(domain.name);
            const zoneOk = isZoneOf(zone, domain.name);
            const rows = setup ? recordRows(setup.records, zoneOk ? zone : guessZone(domain.name), registrar) : [];
            const isOpen = Boolean(expanded[domain.id]);
            const record = verificationRecord(domain.name, domain.verification_token);
            const apex = guessZone(domain.name) === domain.name;
            const statusFor = (purpose: string) =>
              purpose === "ownership"
                ? state.ownership
                : purpose === "dkim"
                  ? state.dkim
                  : purpose.startsWith("mail-from")
                    ? state.mailFrom
                    : null;
            return (
              <li key={domain.id} data-testid="domain-card" className="dash-card dash-card-hover p-5 sm:p-6">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <DashIcon
                      icon={state.unlocked ? ShieldCheck : Globe}
                      tone={state.unlocked ? "success" : verified ? "primary" : "warning"}
                      className="size-9 rounded-lg"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-sm font-semibold">{domain.name}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2">
                        <StatusBadge
                          status={state.unlocked ? "verified" : verified ? "active" : "pending"}
                          label={state.unlocked ? "Sending unlocked" : verified ? "Ownership verified" : "Pending DNS"}
                        />
                        <span className="text-xs text-muted-foreground" aria-live="polite">
                          {progress.percent}% · {progress.next ? `Next: ${progress.next.label}` : "Complete"}
                          {checkedAt[domain.id]
                            ? ` · checked ${checkedAt[domain.id]!.toLocaleTimeString()}`
                            : ""}
                        </span>
                      </span>
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11"
                      aria-expanded={isOpen}
                      onClick={() => {
                        const next = !isOpen;
                        setExpanded((e) => ({ ...e, [domain.id]: next }));
                        if (next && !setup) void check(domain.id, true);
                      }}
                    >
                      {isOpen ? "Hide setup" : "Connect / DNS"}
                      <ChevronDown aria-hidden="true" className={isOpen ? "rotate-180 transition-transform" : "transition-transform"} />
                    </Button>
                    {confirmDelete === domain.id ? (
                      <>
                        <Button size="sm" variant="destructive" className="min-h-11" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(domain.id)}>
                          Remove domain?
                        </Button>
                        <Button size="sm" variant="ghost" className="min-h-11" onClick={() => setConfirmDelete(null)}>
                          Keep
                        </Button>
                      </>
                    ) : (
                      <Button variant="ghost" size="icon" className="size-11" aria-label={`Remove ${domain.name}`} onClick={() => setConfirmDelete(domain.id)}>
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={`Connection progress for ${domain.name}`}
                  aria-valuenow={progress.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress.percent}%` }} />
                </div>
                <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Progress steps">
                  {progress.steps.map((s) => (
                    <li key={s.id} className={s.done ? "font-medium text-success" : "text-muted-foreground"}>
                      {s.done ? "✓ " : "○ "}
                      {s.label}
                    </li>
                  ))}
                </ol>

                {isOpen ? (
                  <div className="mt-5 grid gap-5 border-t pt-5">
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="grid gap-1.5 text-sm font-medium">
                        DNS host / registrar
                        <NativeSelect aria-label={`DNS host for ${domain.name}`} value={registrarId} onChange={(e) => pickRegistrar(e.target.value)} wrapperClassName="w-full min-w-0 sm:w-auto sm:min-w-56">
                          {REGISTRARS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} — {r.region}
                            </option>
                          ))}
                        </NativeSelect>
                      </label>
                      <label className="grid gap-1.5 text-sm font-medium">
                        Root domain (DNS zone)
                        <Input
                          aria-label={`Root domain for ${domain.name}`}
                          value={zone}
                          onChange={(e) => setZones((z) => ({ ...z, [domain.id]: e.target.value.trim().toLowerCase() }))}
                          className="max-w-56 font-mono"
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </label>
                      {registrar.dnsUrl ? (
                        <Button asChild variant="outline" className="min-h-11">
                          <a href={registrar.dnsUrl} target="_blank" rel="noreferrer">
                            Open {registrar.name} <ExternalLink aria-hidden="true" />
                          </a>
                        </Button>
                      ) : null}
                    </div>
                    {!zoneOk ? (
                      <p role="alert" className="text-sm text-destructive">
                        Root domain must be {domain.name} or a parent of it — hosts below use {guessZone(domain.name)} until fixed.
                      </p>
                    ) : null}
                    {apex ? (
                      <p className="rounded-lg bg-warning/10 p-3 text-sm ring-1 ring-warning/25 ring-inset">
                        This is a root domain. If it already sends mail, merge{" "}
                        <code className="font-mono text-xs">include:amazonses.com</code> into its existing SPF
                        record instead of adding a second one, and keep its MX records. A subdomain like{" "}
                        <code className="font-mono text-xs">tx.{domain.name}</code> avoids all of this.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Sending subdomain — your root domain's mail and MX records stay untouched.
                      </p>
                    )}

                    <section aria-label={`${registrar.name} guide`}>
                      <h3 className="text-sm font-semibold">Publish at {registrar.name}</h3>
                      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                        {registrar.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        {registrar.notes.map((n) => (
                          <li key={n}>{n}</li>
                        ))}
                      </ul>
                    </section>

                    <section aria-label="DNS records">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold">
                          DNS records {setup ? `(${rows.length})` : ""}
                        </h3>
                        {setup ? (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="min-h-11"
                              onClick={() =>
                                void navigator.clipboard
                                  .writeText(copyAllText(domain.name, rows))
                                  .then(() => toast.success("All records copied"))
                              }
                            >
                              <Copy aria-hidden="true" /> Copy all
                            </Button>
                            <Button size="sm" variant="outline" className="min-h-11" onClick={() => downloadZone(domain.name, zoneFileText(domain.name, rows))}>
                              <Download aria-hidden="true" /> Zone file
                            </Button>
                          </div>
                        ) : null}
                      </div>

                      {setup ? (
                        <>
                          <div className="mt-3 flex flex-wrap gap-2" aria-label="Verification status">
                            {(
                              [
                                ["Ownership", state.ownership],
                                ["DKIM", state.dkim],
                                ["MAIL FROM", state.mailFrom],
                              ] as const
                            ).map(([label, ok]) => (
                              <Badge key={label} variant={ok ? "success" : "warning"}>
                                {label}: {ok ? "verified" : "pending"}
                              </Badge>
                            ))}
                            <Badge variant={state.unlocked ? "success" : "warning"}>
                              {state.unlocked ? "Sending unlocked" : "Sending locked"}
                            </Badge>
                          </div>
                          {setup.error ? (
                            <p role="alert" className="mt-3 text-sm text-destructive">{setup.error}</p>
                          ) : null}
                          <div className="mt-3">
                            <ScrollTable className="rounded-lg ring-1 ring-border" hint="Swipe to see all DNS columns">
                            <table className="w-full min-w-[640px] text-left text-sm">
                              <caption className="sr-only">DNS records to publish for {domain.name} at {registrar.name}</caption>
                              <thead className="bg-muted/60 text-xs text-muted-foreground">
                                <tr>
                                  <th scope="col" className="px-3 py-2 font-medium">Status</th>
                                  <th scope="col" className="px-3 py-2 font-medium">Type</th>
                                  <th scope="col" className="px-3 py-2 font-medium">Host / Name</th>
                                  <th scope="col" className="px-3 py-2 font-medium">Value</th>
                                  <th scope="col" className="px-3 py-2 font-medium">TTL</th>
                                </tr>
                              </thead>
                              <tbody>
                                {rows.map((r) => {
                                  const ok = statusFor(r.purpose);
                                  return (
                                    <tr key={`${r.type}-${r.fullHost}-${r.purpose}`} className="border-t align-top">
                                      <td className="px-3 py-2">
                                        <span className="flex items-center gap-1.5 text-xs" title={r.label}>
                                          {ok ? (
                                            <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
                                          ) : (
                                            <CircleDashed aria-hidden="true" className="size-4 text-warning" />
                                          )}
                                          {ok === null ? "Publish" : ok ? "Verified" : "Pending"}
                                        </span>
                                        <span className="mt-0.5 block max-w-36 text-xs text-muted-foreground">{r.label}</span>
                                      </td>
                                      <td className="px-3 py-2 font-mono text-xs font-semibold">
                                        {r.type}
                                        {r.priority ? <span className="block font-normal text-muted-foreground">priority {r.priority}</span> : null}
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className="flex items-center gap-1">
                                          <code className="font-mono text-xs break-all">{r.host}</code>
                                          <CopyButton value={r.host} label={`Copy ${r.label} host`} />
                                        </span>
                                        {r.host !== r.fullHost ? (
                                          <span className="block font-mono text-[11px] break-all text-muted-foreground">full: {r.fullHost}</span>
                                        ) : null}
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className="flex items-center gap-1">
                                          <code className="font-mono text-xs break-all">
                                            {r.priority ? `${r.priority} ` : ""}
                                            {r.value}
                                          </code>
                                          <CopyButton value={r.value} label={`Copy ${r.label} value`} />
                                        </span>
                                      </td>
                                      <td className="px-3 py-2 text-xs text-muted-foreground">{r.ttl}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                            </ScrollTable>
                          </div>
                          {!setup.automation ? (
                            <p className="mt-3 text-sm text-muted-foreground">
                              Automatic sending setup is not enabled on this account yet — publish the ownership
                              record and Replay completes DKIM/MAIL FROM onboarding with you.
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <div className="mt-3 grid gap-2 text-sm">
                          <p className="text-muted-foreground">
                            Start with the ownership TXT, or load the full record set (DKIM, SPF, DMARC, MAIL FROM).
                          </p>
                          <div className="flex items-center gap-1">
                            <code className="min-w-0 flex-1 rounded-lg bg-muted px-3 py-2 font-mono text-xs break-all">
                              TXT {record.host} → {record.value}
                            </code>
                            <CopyButton value={record.value} label="Copy ownership value" />
                          </div>
                        </div>
                      )}
                    </section>

                    <div className="flex flex-wrap gap-2">
                      {!verified ? (
                        <Button
                          className="min-h-11"
                          disabled={verifyMutation.isPending}
                          loading={verifyMutation.isPending && verifyMutation.variables === domain.id}
                          onClick={() => verifyMutation.mutate(domain.id)}
                        >
                          <ShieldCheck aria-hidden="true" /> Verify ownership
                        </Button>
                      ) : null}
                      <Button
                        variant={verified && !state.unlocked ? "default" : "outline"}
                        className="min-h-11"
                        disabled={checking[domain.id]}
                        loading={Boolean(checking[domain.id])}
                        onClick={() => void check(domain.id)}
                      >
                        Check all DNS
                      </Button>
                      {state.unlocked ? (
                        <Button
                          className="min-h-11"
                          loading={testMutation.isPending && testMutation.variables === domain.id}
                          onClick={() => testMutation.mutate(domain.id)}
                        >
                          <Send aria-hidden="true" /> Send test to me
                        </Button>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground" aria-live="polite">
                      {state.unlocked
                        ? "Complete. Next: create an API key or compose from this domain."
                        : "Expanded domains recheck automatically every 30 seconds while this tab is visible. DNS usually appears in minutes, sometimes a few hours."}
                    </p>

                    <details className="rounded-lg bg-muted/50 p-4">
                      <summary className="min-h-11 cursor-pointer text-sm font-semibold">
                        Not verifying? Troubleshooting
                      </summary>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                        {troubleshooting(state).map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </details>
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
