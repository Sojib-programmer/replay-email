import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { BookOpen, Globe, KeyRound, LogOut, Mail, Webhook } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { userEmail: data.user.email ?? "" };
  },
  component: DashboardLayout,
});

const NAV = [
  { to: "/emails", label: "Emails", icon: Mail },
  { to: "/api-keys", label: "API keys", icon: KeyRound },
  { to: "/domains", label: "Domains", icon: Globe },
  { to: "/webhooks", label: "Webhooks", icon: Webhook },
] as const;

const navItem =
  "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground";

function DashboardLayout() {
  const { userEmail } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col border-b bg-sidebar md:w-60 md:border-r md:border-b-0">
        <div className="px-5 py-4">
          <Link to="/" aria-label="Replay home">
            <Logo />
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={navItem}>
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
          <Link to="/docs" className={navItem}>
            <BookOpen className="size-4" />
            Docs
          </Link>
        </nav>
        <div className="hidden border-t p-3 md:block">
          <p className="truncate px-2 pb-2 text-xs text-muted-foreground">{userEmail}</p>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={handleSignOut}>
            <LogOut />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
        <div className="mx-auto mt-10 max-w-5xl md:hidden">
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut />
            Sign out
          </Button>
        </div>
      </main>
    </div>
  );
}
