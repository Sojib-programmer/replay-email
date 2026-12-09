import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
      <Link to="/" aria-label="Replay home">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1">
        <Button asChild variant="ghost" size="sm">
          <Link to="/docs">Docs</Link>
        </Button>
        {signedIn ? (
          <Button asChild size="sm">
            <Link to="/emails">Dashboard</Link>
          </Button>
        ) : (
          <Button asChild size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
      </nav>
    </header>
  );
}
