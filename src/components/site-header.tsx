import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
      <Link to="/" aria-label="Replay home">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1">
        <Button asChild variant="ghost" size="sm">
          <Link to="/docs">Docs</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/auth">Sign in</Link>
        </Button>
      </nav>
    </header>
  );
}
