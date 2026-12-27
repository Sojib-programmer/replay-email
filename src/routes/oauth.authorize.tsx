import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { BrandText, Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { mcpOAuthClientInfo, mcpOAuthDecision } from "@/lib/dashboard.functions";
import { MCP_SCOPES, MCP_SCOPE_LABELS, parseScopes, type McpScope } from "@/lib/mcp-oauth";

export const Route = createFileRoute("/oauth/authorize")({
  validateSearch: (search: Record<string, unknown>) => {
    const out: Record<string, string> = {};
    for (const key of [
      "client_id",
      "redirect_uri",
      "response_type",
      "scope",
      "state",
      "code_challenge",
      "code_challenge_method",
      "resource",
    ]) {
      if (typeof search[key] === "string") out[key] = search[key] as string;
    }
    return out;
  },
  head: () => ({
    meta: [
      { title: "Connect to Replay" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Approve an AI app to use your Replay account with limited permissions.",
      },
    ],
  }),
  component: ConsentPage,
});

function ConsentPage() {
  const search = Route.useSearch();
  const query = new URLSearchParams(search).toString();
  const parsed = parseScopes(search["scope"]);
  const requested: McpScope[] = parsed.ok
    ? MCP_SCOPES.filter((s) => parsed.scopes.includes(s))
    : [];
  const [selected, setSelected] = useState<McpScope[]>(requested);
  const [clientName, setClientName] = useState<string | null>(null);
  const [redirectHosts, setRedirectHosts] = useState<string[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    parsed.ok ? "" : "This connection request asks for a permission Replay does not offer.",
  );

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        // Return here after sign-in (auth page reads this, internal paths only).
        sessionStorage.setItem("replay:return-to", `/oauth/authorize?${query}`);
        setReady(true);
        return;
      }
      setEmail(data.session.user.email ?? null);
      try {
        const info = await mcpOAuthClientInfo({ data: { clientId: search["client_id"] ?? "" } });
        if (!info) setError("Unknown app. This connection link is not valid.");
        else {
          setClientName(info.client_name);
          setRedirectHosts(info.redirect_hosts ?? []);
        }
      } catch {
        setError("Could not load this connection request. Try again from your AI app.");
      }
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function decide(approve: boolean) {
    setBusy(true);
    try {
      const scopes = approve
        ? [
            ...selected,
            ...(parsed.ok ? parsed.scopes.filter((s) => !MCP_SCOPES.includes(s as McpScope)) : []),
          ]
        : [];
      const { redirect } = await mcpOAuthDecision({ data: { query, approve, scopes } });
      window.location.assign(redirect);
    } catch (e) {
      setBusy(false);
      toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <main className="gradient-wash flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-7 shadow-[0_24px_60px_-32px_rgba(16,27,56,0.5)] sm:p-9">
        <Link to="/" aria-label="Replay home">
          <Logo />
        </Link>
        <h1 className="mt-7 text-[1.7rem] leading-tight font-semibold tracking-[-0.03em]">
          <BrandText text="Connect to Replay" />
        </h1>
        {!ready ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
        ) : error ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        ) : !email ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Sign in to Replay first, then you can approve this connection. Nothing is shared
              until you approve.
            </p>
            <Button size="lg" className="mt-6 h-12 w-full" asChild>
              <Link to="/auth"><BrandText text="Sign in to Replay" variant="white" /></Link>
            </Button>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              <strong className="text-foreground">{clientName ?? "An AI app"}</strong> wants to
              use your Replay account ({email}). Choose exactly what it may do — you can revoke
              this any time by disconnecting the app.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              App name is supplied by its developer and is not verified by Replay.
              {redirectHosts.length
                ? ` After approval you return to: ${redirectHosts.join(", ")}.`
                : ""}{" "}
              Only approve if you started this connection.
            </p>
            <fieldset className="mt-5 grid gap-2">
              <legend className="sr-only">Permissions</legend>
              {requested.map((scope) => (
                <label
                  key={scope}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border bg-muted/50 px-4 py-3 text-sm"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-current"
                    checked={selected.includes(scope)}
                    onChange={(e) =>
                      setSelected((prev) =>
                        e.target.checked ? [...prev, scope] : prev.filter((s) => s !== scope),
                      )
                    }
                  />
                  <span>
                    {MCP_SCOPE_LABELS[scope]}
                    <span className="block font-mono text-xs text-muted-foreground">{scope}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Sending still needs a verified domain and counts toward your plan limits. The app
              cannot see your API keys, change billing, or verify domains.
            </p>
            <div className="mt-6 flex gap-3">
              <Button
                size="lg"
                variant="outline"
                className="h-12 flex-1"
                disabled={busy}
                onClick={() => void decide(false)}
              >
                Deny
              </Button>
              <Button
                size="lg"
                className="h-12 flex-1"
                disabled={busy || selected.length === 0}
                loading={busy}
                onClick={() => void decide(true)}
              >
                Approve
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
