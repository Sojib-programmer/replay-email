import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, ChevronDown, Globe2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { BrandText, Logo } from "@/components/logo";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { allCountries, searchCountries, type Country } from "@/lib/countries";
import { tablistKeyDown } from "@/lib/tablist-keys";
import { attemptPasswordSignIn } from "@/lib/auth.functions";
import { authRedirectErrorMessage } from "@/lib/auth-error";
import { TURNSTILE_LOGIN_ACTION, turnstileActiveOn, turnstileSiteKey } from "@/lib/turnstile";
import { verifySignupTurnstile } from "@/lib/turnstile.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    mode?: "signup";
    plan?: "launch" | "starter" | "growth";
    reason?: "timeout" | "absolute";
  } => ({
    ...(search["mode"] === "signup" ? { mode: "signup" as const } : {}),
    ...(search["plan"] === "launch" || search["plan"] === "starter" || search["plan"] === "growth"
      ? { plan: search["plan"] }
      : {}),
    ...(search["reason"] === "timeout" || search["reason"] === "absolute"
      ? { reason: search["reason"] }
      : {}),
  }),
  head: ({ match }) => ({
    meta: [
      { title: match.search.mode === "signup" ? "Create account — Replay" : "Sign in — Replay" },
      { name: "robots", content: "noindex" },
      {
        name: "description",
        content: "Sign in to Replay to manage API keys, domains, webhooks and your email log.",
      },
      {
        property: "og:title",
        content: match.search.mode === "signup" ? "Create account — Replay" : "Sign in — Replay",
      },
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

function GitHubLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[18px]!"
      fill="currentColor"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 1.695.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

// Google's dark theme, per its branding guidelines; these colors are fixed by Google, not app tokens.
const providerButton =
  "h-11 w-full gap-2.5 border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] shadow-none hover:bg-[#1f1f20] hover:text-[#E3E3E3]";

type Provider = "google" | "microsoft" | "github";

function CountrySelect({
  value,
  onChange,
  error,
}: {
  value: Country | null;
  onChange: (country: Country) => void;
  error?: string | undefined;
}) {
  const countries = useMemo(allCountries, []);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = searchCountries(countries, query).slice(0, 60);
  return (
    <div className="relative grid gap-1.5">
      <Label htmlFor="auth-country">Country</Label>
      <div className="relative">
        <Globe2
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="auth-country"
          role="combobox"
          aria-expanded={open}
          aria-controls="auth-country-list"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "auth-country-error" : undefined}
          autoComplete="country-name"
          placeholder="Search your country"
          className="pr-9 pl-9"
          value={open ? query : (value?.name ?? "")}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && results[0]) {
              e.preventDefault();
              onChange(results[0]);
              setOpen(false);
            }
          }}
        />
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
      {open ? (
        <ul
          id="auth-country-list"
          role="listbox"
          aria-label="Countries"
          className="absolute bg-card top-full right-0 left-0 z-20 mt-1 max-h-56 overflow-auto rounded-xl border p-1 shadow-xl"
        >
          {results.length ? (
            results.map((c) => (
              <li key={c.code} role="option" aria-selected={value?.code === c.code}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-accent"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                  }}
                >
                  {c.name}
                  <span className="font-mono text-xs text-muted-foreground">{c.code}</span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-sm text-muted-foreground">No country matches.</li>
          )}
        </ul>
      ) : null}
      {error ? (
        <p id="auth-country-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function WelcomePopup({
  country,
  needsConfirmation,
  onClose,
  onContinue,
}: {
  country: Country;
  needsConfirmation: boolean;
  onClose: () => void;
  onContinue: () => void;
}) {
  const continueRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    continueRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 px-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="glass-card w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-corporate relative px-7 py-8 text-white">
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/15 transition hover:bg-white/25"
          >
            <X className="size-5" />
          </button>
          <CheckCircle2 aria-hidden="true" className="size-12" />
          <h2 id="welcome-title" className="mt-4 text-2xl font-extrabold tracking-tight">
            <BrandText text="Welcome to Replay — your account is ready" variant="white" />
          </h2>
          <p className="mt-2 leading-relaxed text-white/85">
            Welcome from {country.name}. There is no queue: open your dashboard, verify your
            sending domain, and send your first email on the free trial.
          </p>
        </div>
        <div className="px-7 py-6">
          <h3 className="font-mono text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Next steps
          </h3>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {needsConfirmation ? (
              <li>Confirm your email from the message we just sent you.</li>
            ) : null}
            <li>Open your dashboard and add your sending domain.</li>
            <li>Verify the domain with the DNS record Replay gives you.</li>
            <li>Create an API key and send your first email.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button ref={continueRef} size="lg" className="flex-1" onClick={onContinue}>
              {needsConfirmation ? "Continue to sign in" : "Continue to dashboard"}
            </Button>
            <Button size="lg" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const { mode: initialMode, plan, reason } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(
    initialMode === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    country?: string;
  }>({});
  const [busy, setBusy] = useState<Provider | "email" | null>(null);
  const [country, setCountry] = useState<Country | null>(null);
  const [step, setStep] = useState(1);
  const [welcome, setWelcome] = useState<{ country: Country; needsConfirmation: boolean } | null>(
    null,
  );
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  // Adaptive login challenge: server asks for Turnstile after repeated
  // failed sign-ins (see login-guard.server.ts).
  const [loginChallenge, setLoginChallenge] = useState(false);
  // Widget only solves on the hostnames registered in Cloudflare; preview
  // and localhost signup stay exactly as before.
  const turnstileSitekey = turnstileSiteKey();
  // Mount-only: SSR and first client render must match (no hydration break).
  const [turnstileActive, setTurnstileActive] = useState(false);
  useEffect(() => {
    setTurnstileActive(turnstileActiveOn(window.location.hostname, turnstileSitekey));
  }, [turnstileSitekey]);

  // Returning from a provider redirect, or already signed in: go straight to the dashboard.
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const authError = authRedirectErrorMessage(hash.get("error"), hash.get("error_description"));
    if (authError) {
      toast.error(authError);
      // Clear the error hash so a refresh does not re-toast the failure.
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    void supabase.auth.getSession().then(({ data }) => {
      if (!data.session) return;
      const back = sessionStorage.getItem("replay:return-to");
      if (back && back.startsWith("/oauth/authorize")) {
        sessionStorage.removeItem("replay:return-to");
        window.location.assign(back);
        return;
      }
      void navigate({ to: "/overview", replace: true });
    }).catch(() => {
      // Session read failed: stay on the sign-in form instead of crashing.
    });
  }, [navigate]);

  async function signIn(provider: Provider) {
    setBusy(provider);
    try {
      if (provider === "github") {
        // Lovable Cloud Auth wraps Google/Microsoft/Apple only, so GitHub
        // goes through Supabase Auth directly. The GitHub provider must be
        // enabled in the project's Auth settings (GitHub OAuth App); until
        // then Supabase returns an error and we say so plainly.
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "github",
          options: {
            redirectTo: `${window.location.origin}/auth`,
            scopes: "read:user user:email",
          },
        });
        if (error) {
          setBusy(null);
          toast.error(
            "GitHub sign-in is not enabled yet — try Google or Microsoft.",
          );
        }
        return;
      }
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.redirected) return;
      setBusy(null);
      if (result.error) return void toast.error("Sign-in failed. Please try again.");
      const back = sessionStorage.getItem("replay:return-to");
      if (back && back.startsWith("/oauth/authorize")) {
        sessionStorage.removeItem("replay:return-to");
        window.location.assign(back);
        return;
      }
      void navigate({ to: "/overview", replace: true });
    } catch {
      setBusy(null);
      toast.error("Sign-in failed. Please try again.");
    }
  }

  async function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    const errors: typeof fieldErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
    if (password.length < 8) errors.password = "Password must be at least 8 characters.";
    if (mode === "signup" && !country) errors.country = "Select your country.";
    if (mode === "signup" && step < 3) {
      const stepErrors: typeof fieldErrors = {};
      if (step === 1 && errors.email) stepErrors.email = errors.email;
      if (step === 2 && errors.password) stepErrors.password = errors.password;
      setFieldErrors(stepErrors);
      if (!Object.keys(stepErrors).length) setStep(step + 1);
      return;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (mode === "signup" && turnstileActive) {
      setBusy("email");
      // The server decides: until TURNSTILE_SECRET_KEY is ferried into
      // Lovable Secrets verification is unconfigured and signup proceeds;
      // after that a missing/invalid token fails here. Tokens are
      // single-use, so mint a fresh one whatever happens next.
      const token = turnstileToken ?? undefined;
      setTurnstileToken(null);
      setTurnstileReset((n) => n + 1);
      let verified = false;
      try {
        verified = (await verifySignupTurnstile({ data: { token } })).ok;
      } catch {
        // Verification endpoint unreachable: do not break signup for an
        // abuse gate. A configured secret still fails closed server-side
        // on missing/invalid tokens whenever the endpoint answers.
        verified = true;
      }
      if (!verified) {
        setBusy(null);
        setFormError("Complete the verification below, then create your account.");
        return;
      }
    } else {
      setBusy("email");
    }
    if (mode === "signin") {
      // Password sign-in goes through the server login guard (lockout,
      // adaptive Turnstile, progressive delay). Only an infrastructure
      // failure falls back to a direct sign-in so a guard outage can
      // never lock every user out; credential verdicts never fall back.
      const token = turnstileToken ?? undefined;
      setTurnstileToken(null);
      setTurnstileReset((n) => n + 1);
      let result: Awaited<ReturnType<typeof attemptPasswordSignIn>> | null = null;
      try {
        result = await attemptPasswordSignIn({
          data: { email, password, ...(token ? { turnstileToken: token } : {}) },
        });
      } catch {
        result = null;
      }
      if (result?.ok) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: result.accessToken,
          refresh_token: result.refreshToken,
        });
        setBusy(null);
        if (sessionError) {
          setFormError("Sign-in failed. Please try again.");
          return void toast.error("Sign-in failed. Please try again.");
        }
      } else if (result && !("fallback" in result)) {
        setBusy(null);
        setLoginChallenge(result.challengeRequired);
        setFormError(result.error);
        return void toast.error(result.error);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        setBusy(null);
        if (error) {
          setFormError(error.message);
          return void toast.error(error.message);
        }
      }
      const back = sessionStorage.getItem("replay:return-to");
      if (back && back.startsWith("/oauth/authorize")) {
        sessionStorage.removeItem("replay:return-to");
        window.location.assign(back);
        return;
      }
      void navigate({ to: "/overview", replace: true });
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          country: country?.code,
          country_name: country?.name,
          ...(plan ? { selected_plan: plan } : {}),
        },
      },
    });
    setBusy(null);
    if (error) {
      setFormError(error.message);
      return void toast.error(error.message);
    }
    if (mode === "signup" && country) {
      setWelcome({ country, needsConfirmation: !data.session });
      return;
    }
    const back = sessionStorage.getItem("replay:return-to");
    if (back && back.startsWith("/oauth/authorize")) {
      sessionStorage.removeItem("replay:return-to");
      window.location.assign(back);
      return;
    }
    void navigate({ to: "/overview", replace: true });
  }

  return (
    <main className="gradient-wash flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-7 shadow-[0_24px_60px_-32px_rgba(16,27,56,0.5)] sm:p-9">
        <Link to="/" aria-label="Replay home">
          <Logo />
        </Link>
        <h1 className="mt-7 text-[1.7rem] leading-tight font-semibold tracking-[-0.03em]">
          <BrandText text={mode === "signup" ? "Create your Replay account" : "Sign in to Replay"} />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your email. Your infrastructure. Your control.
        </p>
        {reason ? (
          <p role="status" className="mt-3 rounded-lg border bg-muted px-3 py-2 text-sm">
            {reason === "timeout"
              ? "You were signed out after 30 minutes without activity. Sign in again to continue."
              : "Your session reached its 12-hour limit. Sign in again to continue."}
          </p>
        ) : null}
        {plan ? (
          <p className="mt-3 rounded-lg border bg-muted px-3 py-2 text-sm">
            Selected plan:{" "}
            <strong>{plan === "launch" ? "Launch $9/month" : plan === "starter" ? "Starter $19/month" : "Growth $49/month"}</strong> — start
            free, we confirm activation by email before any payment.
          </p>
        ) : null}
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
              onClick={() => {
                setMode(m);
                setStep(1);
                setFieldErrors({});
                setFormError("");
                void navigate({
                  to: "/auth",
                  search: {
                    ...(m === "signup" ? { mode: "signup" as const } : {}),
                    ...(plan ? { plan } : {}),
                  },
                  replace: true,
                });
              }}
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
        {mode === "signup" ? (
          <div className="mt-6" aria-label={`Step ${step} of 3`}>
            <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <span>{["Your email", "Set password", "Country & confirm"][step - 1]}</span>
              <span>Step {step} of 3</span>
            </div>
            <div className="mt-2 flex gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} className={n <= step ? "h-1.5 flex-1 rounded-full bg-primary" : "h-1.5 flex-1 rounded-full bg-muted"} />
              ))}
            </div>
          </div>
        ) : null}
        <form onSubmit={(e) => void submitEmail(e)} className="mt-5 grid gap-4" noValidate>
          {mode === "signin" || step === 1 ? (
          <div className="grid gap-1.5">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
              required
            />
            {fieldErrors.email ? (
              <p id="auth-email-error" role="alert" className="text-sm text-destructive">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>
          ) : null}
          {mode === "signin" || step === 2 ? (
          <div className="grid gap-1.5">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
              required
            />
            {fieldErrors.password ? (
              <p id="auth-password-error" role="alert" className="text-sm text-destructive">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>
          ) : null}
          {mode === "signup" && step === 3 ? (
            <div className="grid gap-4">
              <div className="rounded-xl border bg-muted/60 px-4 py-3 text-sm leading-relaxed">
                <p><span className="text-muted-foreground">Email</span><br /><strong>{email}</strong></p>
                <p className="mt-2 text-muted-foreground">Free trial: 200 emails total, no card. Verified domain required.</p>
              </div>
            <CountrySelect value={country} onChange={setCountry} error={fieldErrors.country} />
            {turnstileActive ? (
              <TurnstileWidget
                siteKey={turnstileSitekey}
                resetKey={turnstileReset}
                onToken={setTurnstileToken}
              />
            ) : null}
            </div>
          ) : null}
          {mode === "signin" && loginChallenge && turnstileActive ? (
            <TurnstileWidget
              siteKey={turnstileSitekey}
              resetKey={turnstileReset}
              onToken={setTurnstileToken}
              action={TURNSTILE_LOGIN_ACTION}
            />
          ) : null}
          {formError ? (
            <p id="auth-error" role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}
          <div className="flex gap-3">
            {mode === "signup" && step > 1 ? (
              <Button type="button" variant="outline" className="h-12 px-5" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : null}
            <Button type="submit" size="lg" disabled={busy !== null} loading={busy === "email"} className="h-12 flex-1">
              {busy === "email" ? "Please wait…" : mode === "signin" ? "Sign in" : step < 3 ? "Continue" : "Create account"}
            </Button>
          </div>
          {mode === "signin" ? (
            <button
              type="button"
              className="min-h-11 text-sm text-primary underline-offset-4 hover:underline"
              onClick={() =>
                void (async () => {
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    setFieldErrors({ email: "Enter your email first, then request a reset link." });
                    return;
                  }
                  const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/reset-password`,
                  });
                  if (error) toast.error(error.message);
                  else toast.success("Password reset link sent — check your inbox.");
                })()
              }
            >
              Forgot password?
            </button>
          ) : null}
        </form>
        {mode === "signin" || step === 1 ? (<>
        <p className="mt-6 text-center text-xs font-medium tracking-wide text-muted-foreground uppercase">or continue with</p>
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
          <Button
            type="button"
            className={providerButton}
            disabled={busy !== null}
            loading={busy === "github"}
            onClick={() => void signIn("github")}
          >
            <GitHubLogo />
            Continue with GitHub
          </Button>
        </div>
        </>) : null}
        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          By continuing you agree to Replay's <Link to="/terms" className="underline underline-offset-2">Terms</Link> and <Link to="/privacy" className="underline underline-offset-2">Privacy</Link>.
        </p>
      </div>
      {welcome ? (
        <WelcomePopup
          country={welcome.country}
          needsConfirmation={welcome.needsConfirmation}
          onClose={() => setWelcome(null)}
          onContinue={() => {
            if (welcome.needsConfirmation) {
              setWelcome(null);
              setMode("signin");
            } else {
              void navigate({ to: "/overview", replace: true });
            }
          }}
        />
      ) : null}
    </main>
  );
}
