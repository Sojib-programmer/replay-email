import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import {
  Ban,
  BookOpen,
  ChevronsUpDown,
  CreditCard,
  Globe,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Settings,
  Users,
  Webhook,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { providerLabel } from "@/lib/provider-label";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const meta = data.user.user_metadata ?? {};
    const userName =
      (typeof meta["full_name"] === "string" && meta["full_name"]) ||
      (typeof meta["name"] === "string" && meta["name"]) ||
      data.user.email?.split("@")[0] ||
      "Account";
    return {
      userEmail: data.user.email ?? "",
      userName,
      userProvider: providerLabel(data.user.app_metadata?.provider as string | undefined),
    };
  },
  component: DashboardLayout,
});

const NAV = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/emails", label: "Email activity", icon: Mail },
  { to: "/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/domains", label: "Domains", icon: Globe },
  { to: "/api-keys", label: "API keys", icon: KeyRound },
  { to: "/webhooks", label: "Webhooks", icon: Webhook },
  { to: "/suppressions", label: "Suppressions", icon: Ban },
  { to: "/settings", label: "General settings", icon: Settings },
  { to: "/team", label: "Team members", icon: Users },
  { to: "/billing", label: "Billing (coming soon)", icon: CreditCard },
  { to: "/docs", label: "Docs", icon: BookOpen },
] as const;

const navItem =
  "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground data-[status=active]:bg-gradient-corporate data-[status=active]:font-medium data-[status=active]:text-white data-[status=active]:shadow-md data-[status=active]:shadow-primary/25";

function DashboardLayout() {
  const { userEmail, userName } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const initial = (userName || userEmail || "?").trim().charAt(0).toUpperCase();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const userBlock = (
    <div className="flex min-w-0 items-center gap-2.5 px-2">
      <span
        aria-hidden="true"
        className="icon-chip flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
      >
        {initial}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">{userName}</span>
        <span className="block truncate text-xs text-muted-foreground">{userEmail}</span>
      </span>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col border-b bg-sidebar md:w-60 md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <Link to="/" aria-label="Replay home">
            <Logo />
          </Link>
          <div className="md:hidden">{userBlock}</div>
        </div>
        <div className="px-3 pb-3">
          <button
            type="button"
            disabled
            title="Workspaces are planned; this is your personal workspace"
            className="flex w-full items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-left text-sm opacity-80"
          >
            <span className="min-w-0">
              <span className="block truncate font-medium">{userName} workspace</span>
              <span className="block text-xs text-muted-foreground">
                Personal · workspaces planned
              </span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </div>
        <nav
          aria-label="Dashboard"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible"
        >
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={navItem} activeProps={{ "aria-current": "page" }}>
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t p-3">
          <div className="hidden pb-2 md:block">{userBlock}</div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => void handleSignOut()}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
