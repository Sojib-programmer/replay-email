import { Link } from "@tanstack/react-router";
import { Github, Menu, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Logo } from "@/components/logo";
import { IconChip } from "@/components/icon-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { GITHUB_URL } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const NAV = [
  { to: "/product", label: "Product" },
  { to: "/features", label: "Features" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/self-hosting", label: "Self-hosting" },
  { to: "/docs", label: "Documentation" },
  { to: "/pricing", label: "Pricing" },
  { to: "/roadmap", label: "Roadmap" },
  { to: "/changelog", label: "Changelog" },
] as const;

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) =>
      setSignedIn(Boolean(session)),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
        <Link to="/" aria-label="Replay.email home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Public" className="hidden items-center gap-0.5 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:font-medium data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Repository is private during early access"
          >
            <Github className="size-4" /> GitHub
          </a>
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex">
              <Link to="/overview">Dashboard</Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link to="/early-access">Get early access</Link>
          </Button>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="rounded-md p-2 hover:bg-accent xl:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open ? (
        <nav aria-label="Public mobile" className="grid gap-1 border-t px-5 py-3 xl:hidden">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm hover:bg-accent"
            >
              {n.label}
            </Link>
          ))}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-md px-3 py-2 text-sm hover:bg-accent"
          >
            GitHub (private during early access)
          </a>
          <Link
            to={signedIn ? "/overview" : "/auth"}
            onClick={() => setOpen(false)}
            className="rounded-md px-3 py-2 text-sm hover:bg-accent"
          >
            {signedIn ? "Dashboard" : "Sign in"}
          </Link>
        </nav>
      ) : null}
    </header>
  );
}

const FOOTER: { title: string; links: { label: string; to?: string; href?: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Product", to: "/product" },
      { label: "Features", to: "/features" },
      { label: "How it works", to: "/how-it-works" },
      { label: "Self-hosting", to: "/self-hosting" },
      { label: "Pricing", to: "/pricing" },
      { label: "Roadmap", to: "/roadmap" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Documentation", to: "/docs" },
      { label: "API reference", to: "/docs" },
      { label: "Changelog", to: "/changelog" },
      { label: "GitHub (private, early access)", href: GITHUB_URL },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "FAQ", to: "/faq" },
      { label: "Blog", to: "/blog" },
      { label: "About", to: "/about" },
      { label: "Get early access", to: "/early-access" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Security", to: "/security" },
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Your email. Your infrastructure. Your control. Replay.email is under development;
            planned features are labelled as planned.
          </p>
        </div>
        {FOOTER.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm font-semibold">{col.title}</h2>
            <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.href ? (
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-foreground"
                    >
                      {l.label}
                    </a>
                  ) : (
                    <Link to={l.to!} className="hover:text-foreground">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <p className="mx-auto w-full max-w-6xl px-5 py-4 text-xs text-muted-foreground">
          Replay.email — open-source release planned; the repository is private during early access.
        </p>
      </div>
    </footer>
  );
}

export function PublicPage({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className={cn("mx-auto w-full flex-1 px-5", wide ? "max-w-6xl" : "max-w-3xl")}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: string;
  lead: string;
}) {
  return (
    <section className="py-14">
      <p className="font-mono text-xs tracking-widest text-primary uppercase">{eyebrow}</p>
      <h1 className="mt-3 text-4xl font-semibold text-balance sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{lead}</p>
    </section>
  );
}

export function PlannedBadge({ className }: { className?: string | undefined }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 rounded-full border-mint/70 bg-mint/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-mint" />
      Planned
    </Badge>
  );
}
export function LiveBadge() {
  return (
    <Badge
      variant="secondary"
      className="gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-navy"
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
      Implemented
    </Badge>
  );
}

export function FeatureGrid({
  items,
}: {
  items: { icon: ReactNode; title: string; body: string; planned?: boolean }[];
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((f) => (
        <article key={f.title} className="feature-card rounded-2xl border p-6">
          <div className="flex items-start justify-between gap-3">
            <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
              {f.icon}
            </IconChip>
            {f.planned ? <PlannedBadge /> : <LiveBadge />}
          </div>
          <h3 className="mt-5 text-[17px] font-semibold tracking-tight text-foreground">
            {f.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
        </article>
      ))}
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="bg-gradient-corporate my-16 rounded-2xl px-6 py-10 text-center text-white shadow-xl shadow-primary/20">
      <h2 className="text-2xl font-semibold">Your email. Your infrastructure. Your control.</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-white/85">
        Replay.email is under development. Join early access to follow the self-hosted release;
        managed plans are planned and not purchasable yet.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          asChild
          size="lg"
          className="bg-none bg-white text-navy shadow-lg hover:bg-white/90"
        >
          <Link to="/early-access">Get early access</Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
        >
          <Link to="/docs">Explore documentation</Link>
        </Button>
      </div>
    </section>
  );
}
