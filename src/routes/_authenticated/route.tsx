import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import {
  Ban,
  BookOpen,
  CreditCard,
  Inbox,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  Webhook,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { SessionGuard, broadcastSessionLogout } from "@/components/session-guard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { providerLabel } from "@/lib/provider-label";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async () => {
    // Auth client/network failure must land on /auth, not the root error
    // page (21 Dec 2026 missing-env incident).
    let data: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"];
    try {
      ({ data } = await supabase.auth.getUser());
    } catch {
      throw redirect({ to: "/auth" });
    }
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

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/overview", label: "Overview", icon: LayoutDashboard },
      { to: "/mailbox", label: "Mailbox", icon: Inbox },
      { to: "/emails", label: "Email activity", icon: Mail },
    ],
  },
  {
    label: "Sending",
    items: [
      { to: "/domains", label: "Domains", icon: Globe },
      { to: "/api-keys", label: "API keys", icon: KeyRound },
      { to: "/webhooks", label: "Webhooks", icon: Webhook },
      { to: "/suppressions", label: "Suppressions", icon: Ban },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/billing", label: "Billing", icon: CreditCard },
      { to: "/settings", label: "Settings", icon: Settings },
      { to: "/docs", label: "Docs", icon: BookOpen },
    ],
  },
] as const;

const navItem =
  "group relative flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[status=active]:bg-primary/10 data-[status=active]:text-primary data-[status=active]:before:absolute data-[status=active]:before:top-2 data-[status=active]:before:bottom-2 data-[status=active]:before:left-0 data-[status=active]:before:w-0.5 data-[status=active]:before:rounded-full data-[status=active]:before:bg-primary [&_svg]:size-[18px] [&_svg]:shrink-0";

function DashboardLayout() {
  const { userEmail, userName } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const initial = (userName || userEmail || "?").trim().charAt(0).toUpperCase();

  async function handleSignOut(reason?: "timeout" | "absolute") {
    broadcastSessionLogout(reason ?? "manual");
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({
      to: "/auth",
      search: reason ? { reason } : {},
      replace: true,
    });
  }

  const userBlock = (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-corporate text-sm font-semibold text-white shadow-sm"
      >
        {initial}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold tracking-[-0.01em]">{userName}</span>
        <span className="block truncate text-xs text-muted-foreground">{userEmail}</span>
      </span>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[linear-gradient(180deg,color-mix(in_oklab,var(--primary)_5%,var(--background)),var(--background)_320px)] md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <aside className="flex shrink-0 flex-col border-b border-border bg-card/90 backdrop-blur md:sticky md:top-0 md:h-screen md:w-64 md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
          <Link
            to="/"
            aria-label="Replay home"
            className="rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <div className="min-w-0 md:hidden">{userBlock}</div>
        </div>
        <div className="hidden px-4 pb-2 md:block">
          <div className="rounded-xl border border-border bg-muted/50 px-3.5 py-3">
            <p className="truncate text-sm font-semibold tracking-[-0.01em]">{userName} workspace</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Personal workspace</p>
          </div>
        </div>
        <nav
          aria-label="Dashboard"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:gap-5 md:overflow-y-auto md:px-3 md:py-3"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="contents md:block">
              <p className="dash-eyebrow hidden px-3 pb-1.5 md:block">{group.label}</p>
              <div className="contents md:grid md:gap-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={navItem}
                    activeProps={{ "aria-current": "page" }}
                  >
                    <Icon aria-hidden="true" strokeWidth={1.8} />
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="hidden border-t border-border p-4 md:block">
          {userBlock}
          <Button
            variant="ghost"
            size="sm"
            className="mt-3 w-full justify-start px-2"
            onClick={() => void handleSignOut()}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
        <div className="border-t border-border px-3 py-2 md:hidden">
          <Button
            variant="ghost"
            size="sm"
            className="justify-start px-2"
            onClick={() => void handleSignOut()}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>
      <SessionGuard
        onExpire={(reason) => void handleSignOut(reason === "manual" ? undefined : reason)}
      />
    </div>
  );
}
