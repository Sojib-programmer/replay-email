import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { newPasswordError } from "@/lib/password";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Replay" },
      { name: "robots", content: "noindex" },
      { name: "description", content: "Choose a new password for your Replay account." },
      { property: "og:title", content: "Set a new password — Replay" },
      { property: "og:description", content: "Choose a new password for your Replay account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  // "checking" until the reset link in the address has been turned into a session.
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth
      .getSession()
      .then(({ data }) => setState(data.session ? "ready" : "invalid"))
      .catch(() => setState("invalid"));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problem = newPasswordError(password, confirm);
    setError(problem ?? "");
    if (problem) return;
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return void setError(updateError.message);
    toast.success("Password updated. You're signed in.");
    void navigate({ to: "/overview", replace: true });
  }

  return (
    <main className="gradient-wash flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-7 shadow-[0_24px_60px_-32px_rgba(16,27,56,0.5)] sm:p-9">
        <Link to="/" aria-label="Replay home">
          <Logo />
        </Link>
        <h1 className="mt-7 text-[1.7rem] leading-tight font-semibold tracking-[-0.03em]">
          Set a new password
        </h1>
        {state === "checking" ? (
          <p className="mt-3 text-sm text-muted-foreground" role="status">
            Checking your reset link…
          </p>
        ) : state === "invalid" ? (
          <>
            <p className="mt-3 text-sm text-muted-foreground" role="alert">
              This reset link is invalid or has expired. Request a new one from the sign-in page.
            </p>
            <Button asChild size="lg" className="mt-6 h-12 w-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-5 grid gap-4" noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "new-password-error" : undefined}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "new-password-error" : undefined}
                required
              />
            </div>
            {error ? (
              <p id="new-password-error" role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" size="lg" disabled={busy} loading={busy} className="h-12">
              {busy ? "Please wait…" : "Save new password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
