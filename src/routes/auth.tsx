import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { tablistKeyDown } from "@/lib/tablist-keys";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" } =>
    search["mode"] === "signup" ? { mode: "signup" } : {},
  head: () => ({
    meta: [
      { title: "Sign in — Replay" },
      { name: "robots", content: "noindex" },
      {
        name: "description",
        content: "Sign in to Replay to manage API keys, domains, webhooks and your email log.",
      },
      { property: "og:title", content: "Sign in — Replay" },
      {
        property: "og:description",
        content: "Sign in to Replay to manage API keys, domains, webhooks and your email log.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[18px]!"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function MicrosoftLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[18px]!"
    >
      <path fill="#f25022" d="M2 2h9.5v9.5H2z" />
      <path fill="#7fba00" d="M12.5 2H22v9.5h-9.5z" />
      <path fill="#00a4ef" d="M2 12.5h9.5V22H2z" />
      <path fill="#ffb900" d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  );
}

// Google's dark theme, per its branding guidelines; these colors are fixed by Google, not app tokens.
const providerButton =
  "h-10 w-full gap-2.5 border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] shadow-none hover:bg-[#1f1f20] hover:text-[#E3E3E3]";

type Provider = "google" | "microsoft";

function AuthPage() {
  const navigate = useNavigate();
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(
    initialMode === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState<Provider | "email" | null>(null);

  // Returning from a provider redirect, or already signed in: go straight to the dashboard.
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const authError = hash.get("error_description") ?? hash.get("error");
    if (authError)
      toast.error(
        "Sign-in failed. That provider may not be enabled yet — try Google or Microsoft.",
      );
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/emails", replace: true });
    });
  }, [navigate]);

  async function signIn(provider: Provider) {
    setBusy(provider);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.redirected) return;
      setBusy(null);
      if (result.error) return void toast.error("Sign-in failed. Please try again.");
      void navigate({ to: "/emails", replace: true });
    } catch {
      setBusy(null);
      toast.error("Sign-in failed. Please try again.");
    }
  }

  async function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return setFormError("Enter a valid email address.");
    if (password.length < 8) return setFormError("Password must be at least 8 characters.");
    setBusy("email");
    const { data, error } =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(null);
    if (error) {
      setFormError(error.message);
      return void toast.error(error.message);
    }
    if (mode === "signup" && !data.session)
      return void toast.success("Check your email to confirm your account, then sign in.");
    void navigate({ to: "/overview", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-(image:--glow-primary) px-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8">
        <Link to="/" aria-label="Replay home">
          <Logo />
        </Link>
        <h1 className="mt-6 text-2xl font-semibold">
          {mode === "signup" ? "Create your Replay account" : "Sign in to Replay"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your email. Your infrastructure. Your control.
        </p>
        <div
          role="tablist"
          aria-label="Authentication"
          onKeyDown={tablistKeyDown}
          className="mt-6 grid grid-cols-2 gap-1 rounded-lg border bg-muted p-1"
        >
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              tabIndex={mode === m ? 0 : -1}
              onClick={() => setMode(m)}
              className={
                mode === m
                  ? "min-h-11 rounded-md bg-card px-3 py-2 text-sm font-medium shadow-sm"
                  : "min-h-11 rounded-md px-3 py-2 text-sm text-muted-foreground"
              }
            >
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => void submitEmail(e)} className="mt-5 grid gap-3" noValidate>
          <div className="grid gap-1.5">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={formError ? true : undefined}
              aria-describedby={formError ? "auth-error" : undefined}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={formError ? true : undefined}
              aria-describedby={formError ? "auth-error" : undefined}
              required
            />
          </div>
          {formError ? (
            <p id="auth-error" role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={busy !== null}
            loading={busy === "email"}
            className="h-10 w-full"
          >
            {busy === "email" ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </Button>
        </form>
        <p className="mt-5 text-center text-xs text-muted-foreground">or continue with</p>
        <div className="mt-3 grid gap-3">
          <Button
            type="button"
            className={providerButton}
            disabled={busy !== null}
            loading={busy === "google"}
            onClick={() => void signIn("google")}
          >
            <GoogleLogo />
            Continue with Google
          </Button>
          <Button
            type="button"
            className={providerButton}
            disabled={busy !== null}
            loading={busy === "microsoft"}
            onClick={() => void signIn("microsoft")}
          >
            <MicrosoftLogo />
            Continue with Microsoft
          </Button>
        </div>
      </div>
    </main>
  );
}
