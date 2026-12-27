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
import { useEffect, useRef, useState, type ReactNode } from "react";

import { BrandText, Logo, WordmarkInline } from "@/components/logo";
import { Reveal } from "@/components/reveal";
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
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try {
      void supabase.auth
        .getSession()
        .then(({ data }) => setSignedIn(Boolean(data.session)))
        .catch(() => setSignedIn(false));
      const { data } = supabase.auth.onAuthStateChange((_e, session) =>
        setSignedIn(Boolean(session)),
      );
      return () => data.subscription.unsubscribe();
    } catch {
      setSignedIn(false);
      return undefined;
    }
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="glass-header sticky top-0 z-40">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 py-3">
        <Link to="/" aria-label="Replay home" className="inline-flex min-h-11 shrink-0 items-center rounded-md">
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
            ref={menuButtonRef}
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="grid size-11 place-items-center rounded-md hover:bg-accent lg:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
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
    { label: "Features", to: "/features" }, { label: "Pricing", to: "/pricing" },
    { label: "Use cases", to: "/use-cases" }, { label: "Case studies", to: "/case-studies" },
  ]},
  { title: "Developers", links: [
    { label: "Docs", to: "/docs" }, { label: "Developers", to: "/developers" },
    { label: "Self-hosting", to: "/self-hosting" }, { label: "Changelog", to: "/changelog" },
  ]},
  { title: "Company", links: [
    { label: "About", to: "/about" }, { label: "Team", to: "/about" },
    { label: "Careers", href: "https://labour.bd" }, { label: "Investors", to: "/contact" },
    { label: "Contact", to: "/contact" }, { label: "Press", to: "/press" },
  ]},
  { title: "Legal", links: [
    { label: "Privacy", to: "/privacy" }, { label: "Terms", to: "/terms" },
    { label: "Security", to: "/security" }, { label: "DPA", to: "/dpa" },
  ]},
];

const footerLinkClass =
  "group inline-flex min-h-11 items-center gap-1.5 text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none";

function FooterLinkLabel({ label }: { label: string }) {
  return (
    <>
      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-out group-hover:bg-[length:100%_1px] group-focus-visible:bg-[length:100%_1px] motion-reduce:transition-none">
        {label}
      </span>
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5 shrink-0 -translate-x-0.5 translate-y-0.5 opacity-35 transition duration-300 ease-out group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
      />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative border-t bg-card/60">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.25fr_repeat(4,minmax(0,1fr))] lg:gap-8">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Managed transactional email and mailbox infrastructure — live today; open-source AGPL repo public; Docker self-host pack on the roadmap.
          </p>
          <p className="mt-5 text-sm text-muted-foreground">
            A <a href="https://marketsyncglobal.com" target="_blank" rel="noreferrer" className="font-semibold text-foreground underline-offset-4 hover:underline">MarketSync Global</a> product
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a href="https://x.com/replayemail" target="_blank" rel="noreferrer" aria-label="Replay on X (@replayemail)" className="inline-flex size-11 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:text-foreground">
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <a href="https://www.linkedin.com/company/replay-email/" target="_blank" rel="noreferrer" aria-label="Replay on LinkedIn" className="inline-flex size-11 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:text-foreground">
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"/></svg>
            </a>
            <a href="https://github.com/Sojib-programmer/replay-email" target="_blank" rel="noreferrer" aria-label="Replay on GitHub" className="inline-flex size-11 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:text-foreground">
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
            </a>
            <a href="https://medium.com/replay-email" target="_blank" rel="noreferrer" aria-label="Replay on Medium" className="inline-flex size-11 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:text-foreground">
              <span aria-hidden="true" className="font-serif text-base font-bold leading-none">M</span>
            </a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-4">
          {FOOTER.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{col.title}</h2>
              <ul className="mt-5 grid gap-1.5 text-[15px]">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className={footerLinkClass}><FooterLinkLabel label={l.label} /></a>
                    ) : (
                      <Link to={l.to!} className={footerLinkClass}><FooterLinkLabel label={l.label} /></Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-muted-foreground sm:px-8">
          <p><span className="font-semibold text-foreground">Replay</span> — Your email. Your infrastructure. Your control.</p>
          <p className="text-xs tracking-wide">
            <a href="https://replay.email" className="font-medium text-foreground underline-offset-4 hover:underline">Powered by Replay</a>
            {" · "}Launched 10 December 2026
          </p>
        </div>
      </div>
    </footer>
  );
}

export function PublicPage({
  children,
  wide,
  mainClassName,
}: {
  children: ReactNode;
  wide?: boolean;
  mainClassName?: string;
}) {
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
        tabIndex={-1}
        className={cn("mx-auto w-full flex-1 px-5", wide ? "max-w-6xl" : "max-w-3xl", mainClassName)}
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
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-[2.5rem] sm:leading-[1.1]"><BrandText text={title} /></h1>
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
      {items.map((f, i) => (
        <Reveal key={f.title} as="article" delay={(i % 3) * 70} className="feature-card premium-card rounded-2xl border bg-card p-6 shadow-[0_1px_2px_rgba(16,27,56,0.05),0_16px_36px_-28px_rgba(16,27,56,0.45)]">
          <div className="flex items-start justify-between gap-3">
            <IconChip className="icon-tile size-11 rounded-xl [&_svg]:size-5 [&_svg]:stroke-[1.8]">
              {f.icon}
            </IconChip>
          </div>
          <h2 className="mt-5 text-base font-semibold tracking-tight text-foreground">
            <BrandText text={f.title} />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
        </Reveal>
      ))}
    </div>
  );
}

export function FinalCta() {
  return (
    <Reveal as="section" className="my-12 rounded-3xl border bg-card px-6 py-9 text-center shadow-[0_24px_50px_-32px_rgba(16,27,56,0.45)] sm:px-10">
      <h2 className="flex flex-wrap items-baseline justify-center gap-x-[0.32em] text-3xl font-semibold tracking-[-0.03em] text-balance">
        Join <WordmarkInline />
      </h2>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
        Your domain. Your log. Email you own.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
        <Button asChild size="lg">
          <Link to="/auth" search={{ mode: "signup" }}>Create free account</Link>
        </Button>
        <Link to="/docs" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Read docs
        </Link>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Free trial · No card · Verified domain required</p>
    </Reveal>
  );
}

export function CtaBand() {
  return <FinalCta />;
}

export function AgentFlow() {
  const steps = [
    ["1 · Sign in", "Google, Microsoft or email. OAuth is sign-in only — sending uses your API key."],
    ["2 · Verify domain", "Prove your domain in the dashboard. Nothing sends before this."],
    ["3 · Connect agent", "MCP live at /api/public/mcp — OAuth sign-in for ChatGPT, Claude, Gemini, Grok. SDK/CLI in repo, not npm yet."],
    ["4 · One test", "Agent sends one test to you, then shows the log status before real users."],
  ] as const;
  return (
    <section aria-label="Connect your AI agent" className="py-12">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">AI-era connect</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Your agent connects in four plain steps</h2>
      <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([label, body], i) => (
          <Reveal key={label} as="li" delay={i * 70} className="premium-card rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-30px_rgba(16,27,56,0.45)]">
            <p className="text-sm font-semibold text-primary">{label}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
