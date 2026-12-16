import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  Check,
  CircleHelp,
  Code2,
  Download,
  Cookie,
  FileText,
  Gauge,
  Github,
  Handshake,
  History,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogIn,
  Map,
  Menu,
  Newspaper,
  Package,
  ReceiptText,
  Route,
  Scale,
  ScrollText,
  Server,
  ShieldCheck,
  Sparkles,
  Tags,
  Terminal,
  UserPlus,
  Workflow,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Logo } from "@/components/logo";
import { IconChip } from "@/components/icon-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { GITHUB_URL } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const NAV = [
  { to: "/product", label: "Product", icon: <Package /> },
  { to: "/features", label: "Features", icon: <Sparkles /> },
  { to: "/download", label: "Download", icon: <Download /> },
  { to: "/how-it-works", label: "How it works", icon: <Workflow /> },
  { to: "/self-hosting", label: "Self-hosting", icon: <Server /> },
  { to: "/compare", label: "Compare", icon: <Scale /> },
  { to: "/partnership", label: "Partnership", icon: <Handshake /> },
  { to: "/docs", label: "Documentation", icon: <BookOpen /> },
  { to: "/pricing", label: "Pricing", icon: <Tags /> },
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
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
        <Link to="/" aria-label="Replay home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Public" className="hidden items-center gap-0.5 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="inline-flex min-h-11 items-center rounded-md px-2 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:font-medium data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Replay on GitHub"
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
            className="grid size-11 place-items-center rounded-md hover:bg-accent xl:hidden"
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
          className="glass-panel grid gap-1 border-t px-4 py-3 xl:hidden"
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
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={mobileLinkClass}>
            <IconChip className="size-9 rounded-xl shadow-md shadow-primary/20 transition group-hover:scale-105 [&_svg]:size-4.5">
              <Github />
            </IconChip>
            GitHub
            <ArrowUpRight className="ml-auto size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
          </a>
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
  {
    title: "Product",
    links: [
      { label: "Product", to: "/product" },
      { label: "Features", to: "/features" },
      { label: "Use cases", to: "/use-cases" },
      { label: "How it works", to: "/how-it-works" },
      { label: "Self-hosting", to: "/self-hosting" },
      { label: "Compare", to: "/compare" },
      { label: "Kyify case study", to: "/case-studies/kyify" },
      { label: "Partnership", to: "/partnership" },
      { label: "Download", to: "/download" },
      { label: "Pricing", to: "/pricing" },
      { label: "Roadmap", to: "/roadmap" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Documentation", to: "/docs" },
      { label: "Developers", to: "/developers" },
      { label: "API reference", to: "/docs" },
      { label: "Changelog", to: "/changelog" },
      { label: "GitHub", href: GITHUB_URL },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "FAQ", to: "/faq" },
      { label: "Blog", to: "/blog" },
      { label: "Deliverability guide", to: "/guides/email-deliverability" },
      { label: "Transactional API guide", to: "/guides/transactional-email-api" },
      { label: "Self-hosted guide", to: "/guides/self-hosted-email" },
      { label: "SPF/DKIM/DMARC guide", to: "/guides/email-authentication" },
      { label: "About", to: "/about" },
      { label: "Contact", to: "/contact" },
      { label: "Get started", to: "/early-access" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Press", to: "/press" },
      { label: "Security", to: "/security" },
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
      { label: "Acceptable use", to: "/acceptable-use" },
      { label: "Refund policy", to: "/refund-policy" },
      { label: "Cookie policy", to: "/cookie-policy" },
      { label: "DPA", to: "/dpa" },
      { label: "Subprocessors", to: "/subprocessors" },
      { label: "Data retention", to: "/data-retention" },
    ],
  },
];

const FOOTER_COL_ICONS: Record<string, ReactNode> = {
  Product: <Package />,
  Developers: <Code2 />,
  Resources: <Boxes />,
  Company: <Scale />,
};

const FOOTER_LINK_ICONS: Record<string, ReactNode> = {
  Product: <Package />,
  Features: <Sparkles />,
  "Use cases": <Boxes />,
  "How it works": <Workflow />,
  "Self-hosting": <Server />,
  Compare: <Scale />,
  Partnership: <Handshake />,
  Download: <Download />,
  Pricing: <Tags />,
  Roadmap: <Map />,
  Documentation: <BookOpen />,
  Developers: <Terminal />,
  "API reference": <Code2 />,
  Changelog: <History />,
  GitHub: <Github />,
  FAQ: <CircleHelp />,
  Blog: <Newspaper />,
  "Deliverability guide": <Inbox />,
  "Transactional API guide": <Route />,
  "Self-hosted guide": <Server />,
  "SPF/DKIM/DMARC guide": <ShieldCheck />,
  About: <Boxes />,
  Contact: <LifeBuoy />,
  "Get started": <Gauge />,
  Press: <Newspaper />,
  Security: <ShieldCheck />,
  Privacy: <Lock />,
  Terms: <ScrollText />,
  "Acceptable use": <FileText />,
  "Refund policy": <ReceiptText />,
  "Cookie policy": <Cookie />,
};

export function SiteFooter() {
  return (
    <footer className="glass-panel relative overflow-hidden border-t">
      <div
        aria-hidden="true"
        className="bg-gradient-accent absolute inset-x-0 top-0 h-1 opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div>
          <Logo className="text-2xl font-extrabold tracking-tight [&_img]:size-10" />
          <p className="text-gradient mt-4 max-w-xs text-lg leading-snug font-extrabold tracking-tight">
            Your email. Your infrastructure. Your control.
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            The self-hosted transactional email API for developers who refuse to rent their sending
            stack.
          </p>
          <p className="mt-5 text-sm font-semibold tracking-tight">
            A{" "}
            <a
              href="https://marketsyncglobal.com"
              target="_blank"
              rel="noreferrer"
              className="text-gradient font-extrabold underline-offset-4 hover:underline"
            >
              MarketSync Global
            </a>{" "}
            product
          </p>
        </div>
        {FOOTER.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="flex items-center gap-2.5 text-base font-extrabold tracking-[0.14em] uppercase">
              <IconChip className="size-8 rounded-lg shadow-md shadow-primary/25 [&_svg]:size-4">
                {FOOTER_COL_ICONS[col.title]}
              </IconChip>
              <span className="text-gradient">{col.title}</span>
            </h2>
            <ul className="mt-5 grid gap-1 text-sm font-medium text-muted-foreground">
              {col.links.map((l) => {
                const inner = (
                  <>
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-accent/70 text-primary transition group-hover:bg-primary group-hover:text-white [&_svg]:size-3.5">
                      {FOOTER_LINK_ICONS[l.label] ?? <ArrowUpRight />}
                    </span>
                    <span className="transition group-hover:translate-x-0.5">{l.label}</span>
                  </>
                );
                const cls =
                  "group flex min-h-11 items-center gap-2.5 rounded-lg px-1.5 py-1.5 transition hover:bg-accent/70 hover:text-foreground";
                return (
                  <li key={l.label}>
                    {l.href ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className={cls}>
                        {inner}
                      </a>
                    ) : (
                      <Link to={l.to!} className={cls}>
                        {inner}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      <div className="relative border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5">
          <p className="text-sm font-extrabold tracking-tight">
            Replay{" "}
            <span className="font-semibold text-muted-foreground">
              — Your email. Your infrastructure. Your control.
            </span>
          </p>
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            Launched 10 December 2026 · Self-hosted · API-first · No lock-in
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none relative overflow-hidden select-none">
        <p className="text-primary -mb-[0.18em] text-center text-[clamp(4.5rem,19vw,17rem)] leading-[0.78] font-extrabold tracking-[-0.04em] whitespace-nowrap opacity-[0.06]">
          REPLAY
        </p>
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
    <section className="py-14">
      <p className="font-mono text-xs tracking-widest text-primary uppercase">{eyebrow}</p>
      <h1 className="mt-3 text-4xl font-semibold text-balance sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{lead}</p>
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
        <article key={f.title} className="feature-card glass-card rounded-2xl border p-6">
          <div className="flex items-start justify-between gap-3">
            <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
              {f.icon}
            </IconChip>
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

const FINAL_CTA_POINTS = [
  "Own your domain and data; managed SES today, self-host path yours",
  "API keys + verified domains, enforced before anything sends",
  "Signed webhooks + full message logs for every state change",
  "Managed delivery via Amazon SES; self-hosted Postal path under your control",
  "No lock-in — your data and infrastructure stay yours",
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
