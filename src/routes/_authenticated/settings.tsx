import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { providerLabel } from "@/lib/provider-label";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [{ title: "Settings — Replay.email" }, { name: "robots", content: "noindex" }],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState("—");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const meta = data.user.user_metadata ?? {};
      setName(
        (typeof meta["full_name"] === "string" && meta["full_name"]) ||
          (typeof meta["name"] === "string" && meta["name"]) ||
          "",
      );
      setEmail(data.user.email ?? "");
      setProvider(providerLabel(data.user.app_metadata?.provider as string | undefined));
    });
  }, []);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    setSaving(false);
    if (error) return void toast.error("Could not save your display name. Please try again.");
    toast.success("Display name saved");
    await router.invalidate();
  }

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Customise how your account appears in Replay.email."
      />
      <form
        onSubmit={(event) => void handleSave(event)}
        className="max-w-md rounded-xl border bg-card p-6"
      >
        <div className="grid gap-2">
          <Label htmlFor="display-name">Display name</Label>
          <Input
            id="display-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            autoComplete="name"
          />
        </div>
        <dl className="mt-6 grid gap-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="truncate font-medium">{email || "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Sign-in provider</dt>
            <dd className="font-medium">{provider}</dd>
          </div>
        </dl>
        <Button type="submit" className="mt-6" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </form>
      <div className="mt-6 max-w-md rounded-xl border bg-card p-6">
        <h2 className="text-base font-semibold">Sign out</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign out of Replay.email on this device.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => void handleSignOut()}>
          <LogOut />
          Sign out
        </Button>
      </div>
    </div>
  );
}
