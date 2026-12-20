import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  LayoutDashboard,
  LogIn,
  Menu,
  Newspaper,
  Package,
  Tags,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Logo } from "@/components/logo";
import { IconChip } from "@/components/icon-chip";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const NAV = [
  { to: "/product", label: "Product", icon: <Package /> },
  { to: "/docs", label: "Docs", icon: <BookOpen /> },
  { to: "/pricing", label: "Pricing", icon: <Tags /> },
  { to: "/blog", label: "Blog", icon: <Newspaper /> },
] as const;

const mobileLinkClass =
  "group flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-semibold tracking-tight transition hover:bg-accent data-[status=active]:bg-accent";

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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="glass-header sticky top-0 z-40">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 py-3">
        <Link to="/" aria-label="Replay home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Public" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-[15px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:font-medium data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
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
          {!signedIn ? (
            <Button asChild size="sm">
              <Link to="/auth" search={{ mode: "signup" }}>
                Create account
              </Link>
            </Button>
          ) : null}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="grid size-11 place-items-center rounded-md hover:bg-accent lg:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open ? (
        <nav
          id="mobile-nav"
          aria-label="Public mobile"
          className="glass-panel grid gap-1 border-t px-4 py-3 lg:hidden"
        >
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className={mobileLinkClass}>
              <IconChip className="size-9 rounded-xl shadow-md shadow-primary/20 transition group-hover:scale-105 [&_svg]:size-4.5">
                {n.icon}
              </IconChip>
              {n.label}
              <ArrowUpRight className="ml-auto size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
            </Link>
          ))}
          <Link
            to={signedIn ? "/overview" : "/auth"}
            onClick={() => setOpen(false)}
            className={mobileLinkClass}
          >
            <IconChip className="size-9 rounded-xl shadow-md shadow-primary/20 transition group-hover:scale-105 [&_svg]:size-4.5">
              {signedIn ? <LayoutDashboard /> : <LogIn />}
            </IconChip>
            {signedIn ? "Dashboard" : "Sign in"}
            <ArrowUpRight className="ml-auto size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
          </Link>
          {!signedIn ? (
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              onClick={() => setOpen(false)}
              className={mobileLinkClass}
            >
              <IconChip className="size-9 rounded-xl shadow-md shadow-primary/20 transition group-hover:scale-105 [&_svg]:size-4.5">
                <UserPlus />
              </IconChip>
              Create account
              <ArrowUpRight className="ml-auto size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
            </Link>
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}

const FOOTER: { title: string; links: { label: string; to?: string; href?: string }[] }[] = [
  { title: "Product", links: [
    { label: "Product", to: "/product" }, { label: "Pricing", to: "/pricing" },
    { label: "Docs", to: "/docs" }, { label: "Blog", to: "/blog" },
  ]},
  { title: "Company", links: [
    { label: "About", to: "/about" }, { label: "Contact", to: "/contact" },
    { label: "Press", to: "/press" }, { label: "Partnership", to: "/partnership" },
  ]},
  { title: "Legal", links: [
    { label: "Privacy", to: "/privacy" }, { label: "Terms", to: "/terms" },
    { label: "Security", to: "/security" }, { label: "DPA", to: "/dpa" },
  ]},
];

export function SiteFooter() {
  return (
    <footer className="relative border-t bg-card/60">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Transactional email and mailbox infrastructure you control — managed today, self-host path yours.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            A <a href="https://marketsyncglobal.com" target="_blank" rel="noreferrer" className="font-semibold text-foreground underline-offset-4 hover:underline">MarketSync Global</a> product
          </p>
        </div>
        {FOOTER.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{col.title}</h2>
            <ul className="mt-4 grid gap-1 text-[15px]">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to!} className="inline-flex min-h-9 items-center text-muted-foreground transition hover:text-foreground">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-sm text-muted-foreground">
          <p><span className="font-semibold text-foreground">Replay</span> — Your email. Your infrastructure. Your control.</p>
          <p className="text-xs tracking-wide">Launched 10 December 2026</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicPage({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="gradient-wash flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main
        id="main-content"
        className={cn("mx-auto w-full flex-1 px-5", wide ? "max-w-6xl" : "max-w-3xl")}
      >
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
    <section className="py-14 sm:py-20">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">{eyebrow}</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-[3.25rem] sm:leading-[1.05]">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{lead}</p>
    </section>
  );
}

export function FeatureGrid({
  items,
}: {
  items: { icon: ReactNode; title: string; body: string }[];
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((f) => (
        <article key={f.title} className="feature-card rounded-2xl border bg-card p-6 shadow-[0_1px_2px_rgba(16,27,56,0.05),0_16px_36px_-28px_rgba(16,27,56,0.45)]">
          <div className="flex items-start justify-between gap-3">
            <IconChip className="icon-tile size-11 rounded-xl [&_svg]:size-5 [&_svg]:stroke-[1.8]">
              {f.icon}
            </IconChip>
          </div>
          <h3 className="mt-5 text-base font-semibold tracking-tight text-foreground">
            {f.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
        </article>
      ))}
    </div>
  );
}

const FINAL_CTA_POINTS = [
  "Verified domain before anything sends",
  "Signed webhooks + full message log",
  "Managed SES today, self-host path yours",
] as const;

export function FinalCta() {
  return (
    <section className="bg-gradient-corporate glass-cta relative my-16 overflow-hidden rounded-3xl px-6 py-12 text-white shadow-2xl shadow-primary/25 sm:px-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-10 size-64 rounded-full bg-white/15 blur-3xl"
      />
      <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="font-mono text-xs font-bold tracking-[0.22em] text-white/80 uppercase">
            Join Replay
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
            Stop renting your email. Start owning it.
          </h2>
          <p className="mt-3 max-w-xl leading-relaxed text-white/85">
            Create your account, verify your domain, and send through infrastructure you control —
            not a shared pool you pray over.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="bg-none bg-white px-7 text-base font-extrabold text-navy shadow-xl hover:bg-white/90"
            >
              <Link to="/auth" search={{ mode: "signup" }}>
                Create free account
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 px-7 text-base font-bold text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/docs">Read documentation</Link>
            </Button>
          </div>
        </div>
        <ul className="grid gap-3">
          {FINAL_CTA_POINTS.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur transition hover:bg-white/15"
            >
              <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-md">
                <Check className="size-4 stroke-[3]" />
              </span>
              <span className="text-sm leading-relaxed font-semibold">{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="bg-gradient-corporate glass-cta my-16 rounded-2xl px-6 py-10 text-center text-white">
      <h2 className="text-2xl font-semibold">Your email. Your infrastructure. Your control.</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-white/85">
        Start sending with the email API you own — self-hosted or managed.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          asChild
          size="lg"
          className="bg-none bg-white text-navy shadow-lg hover:bg-white/90"
        >
          <Link to="/early-access">Get started</Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
        >
          <Link to="/docs">Explore documentation</Link>
        </Button>
      </div>
    </section>
  );
}

export function AgentFlow() {
  const steps = [
    ["1 · Sign in", "Google, Microsoft or email. OAuth is sign-in only — sending uses your API key."],
    ["2 · Verify domain", "Prove your domain in the dashboard. Nothing sends before this."],
    ["3 · Connect agent", "MCP live at /api/public/mcp: send_email, list_emails, get_email. SDK/CLI in repo, not npm yet."],
    ["4 · One test", "Agent sends one test to you, then shows the log status before real users."],
  ] as const;
  return (
    <section aria-label="Connect your AI agent" className="py-12">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">AI-era connect</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Your agent connects in four plain steps</h2>
      <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([label, body]) => (
          <li key={label} className="rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
            <p className="text-sm font-semibold text-primary">{label}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
