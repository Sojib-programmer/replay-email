import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { captureClientError, initSentryClient } from "../lib/sentry-client";
import { Logo } from "@/components/logo";
import { RouteProgress, SplashLoader } from "@/components/loading";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="gradient-wash flex min-h-screen items-center justify-center px-4">
      <div className="glass-panel max-w-md rounded-2xl border px-8 py-10 text-center">
        <Link to="/" aria-label="Replay home" className="inline-flex">
          <Logo />
        </Link>
        <h1 className="mt-6 text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    // No-op unless VITE_SENTRY_DSN is set; scrubbed + noise-capped in sentry.ts.
    void captureClientError(error, { source: "react_error_boundary" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              // Stale-chunk / failed dynamic import after a deploy cannot
              // recover by resetting the boundary — the old chunk URL is
              // gone. Hard-reload once to fetch the current build.
              const msg = error instanceof Error ? error.message : String(error);
              if (/chunk|dynamically imported|importing a module|Loading CSS/i.test(msg)) {
                window.location.reload();
                return;
              }
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "google-site-verification", content: "nqjMVJILujL3Q5iKdusvO8FuaipszkA3xV2_W0vs3Ag" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Replay — Email from your domain, with proof it arrived" },
      {
        name: "description",
        content:
          "Replay runs the email behind a whole ecosystem of live products — sent from your own domain, with proof it arrived. Your email. Your infrastructure. Your control.",
      },
      { name: "author", content: "Replay" },
      { name: "theme-color", content: "#101B38" },
      { property: "og:site_name", content: "Replay" },
      { property: "og:image", content: "https://replay.email/og-image.png" },
      { name: "twitter:image", content: "https://replay.email/og-image.png" },
      { property: "og:title", content: "Replay — Email from your domain, with proof it arrived" },
      {
        property: "og:description",
        content:
          "Replay runs the email behind a whole ecosystem of live products — sent from your own domain, with proof it arrived. Your email. Your infrastructure. Your control.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "alternate", type: "text/plain", href: "/llms.txt", title: "Replay for AI agents (llms.txt)" },
      { rel: "alternate", type: "text/plain", href: "/llms-full.txt", title: "Replay full reference for AI agents" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    initSentryClient();
  }, []);

  useEffect(() => {
    // Never let auth-client construction/listener failure blank the whole
    // site (21 Dec 2026: missing VITE_SUPABASE_* in the build threw here and
    // every page showed the root error boundary). Public pages must render
    // even if auth is unavailable; dashboard routes guard themselves.
    try {
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
        // Defer out of the auth callback: calling router/query invalidation
        // synchronously inside onAuthStateChange can deadlock against
        // Supabase's auth lock when beforeLoad calls getUser().
        setTimeout(() => {
          void router.invalidate();
          if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
        }, 0);
      });
      return () => data.subscription.unsubscribe();
    } catch (err) {
      console.error("[auth] listener unavailable", err);
      return undefined;
    }
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouteProgress />
      <SplashLoader />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster theme="light" position="bottom-right" />
    </QueryClientProvider>
  );
}
