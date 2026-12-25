import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  DatabaseZap,
  Download,
  LogOut,
  Save,
  Settings as SettingsIcon,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SectionCard } from "@/components/dashboard-ui";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  cancelAccountDeletion,
  exportAccountData,
  getRetentionState,
  requestAccountDeletion,
  updateRetentionSettings,
} from "@/lib/dashboard.functions";
import { providerLabel } from "@/lib/provider-label";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [{ title: "Settings — Replay" }, { name: "robots", content: "noindex" }],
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
        icon={SettingsIcon}
        eyebrow="Account"
        title="Settings"
        description="Customize how your account appears in Replay."
      />
      <SectionCard
        title="Profile"
        description="Your display name across this workspace."
        icon={UserRound}
        className="max-w-xl"
      >
        <form onSubmit={(event) => void handleSave(event)}>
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
          <dl className="mt-6 grid gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="truncate font-medium">{email || "—"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Sign-in provider</dt>
              <dd className="font-medium">{provider}</dd>
            </div>
          </dl>
          <Button type="submit" className="mt-6" loading={saving}>
            <Save aria-hidden="true" />
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </SectionCard>
      <RetentionSection accountEmail={email} />
      <SectionCard
        title="Sign out"
        description="Sign out of Replay on this device. Your domains, keys and email history stay in the workspace."
        icon={LogOut}
        className="mt-6 max-w-xl"
      >
        <Button variant="outline" onClick={() => void handleSignOut()}>
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </SectionCard>
    </div>
  );
}

type RetentionState = {
  settings: { bodyDays: number; metadataDays: number };
  persisted: boolean;
  available: boolean;
  deletion: { status: string; requestedAt: string; executeAfter: string } | null;
};

/** Retention periods, data export, account deletion (30-day grace). */
function RetentionSection({ accountEmail }: { accountEmail: string }) {
  const loadState = useServerFn(getRetentionState);
  const saveSettings = useServerFn(updateRetentionSettings);
  const exportData = useServerFn(exportAccountData);
  const requestDeletion = useServerFn(requestAccountDeletion);
  const cancelDeletion = useServerFn(cancelAccountDeletion);
  const [state, setState] = useState<RetentionState | null>(null);
  const [bodyDays, setBodyDays] = useState("30");
  const [metadataDays, setMetadataDays] = useState("365");
  const [phrase, setPhrase] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function refresh() {
    try {
      const next = (await loadState()) as RetentionState;
      setState(next);
      setBodyDays(String(next.settings.bodyDays));
      setMetadataDays(String(next.settings.metadataDays));
    } catch {
      setState(null);
    }
  }
  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSaveRetention() {
    setBusy("save");
    try {
      const result = await saveSettings({
        data: { bodyDays: Number(bodyDays), metadataDays: Number(metadataDays) },
      });
      if (!result.ok) toast.error(result.error);
      else {
        toast.success("Retention settings saved");
        await refresh();
      }
    } catch {
      toast.error("Body must be 1–90 days and metadata 30–730 days, at least the body period.");
    } finally {
      setBusy(null);
    }
  }

  async function handleExport() {
    setBusy("export");
    try {
      const data = await exportData();
      const blob = new Blob([data.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    } catch {
      toast.error("Could not export your data. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleRequestDeletion() {
    setBusy("delete");
    try {
      const result = await requestDeletion({ data: { phrase, email: confirmEmail } });
      if (!result.ok) toast.error(result.error);
      else {
        toast.success("Deletion scheduled. Sending is now disabled; you can cancel below.");
        setPhrase("");
        setConfirmEmail("");
        await refresh();
      }
    } catch {
      toast.error("Could not schedule deletion. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleCancelDeletion() {
    setBusy("cancel");
    try {
      const result = await cancelDeletion();
      if (!result.ok) toast.error(result.error);
      else {
        toast.success(result.cancelled ? "Deletion cancelled" : "No pending deletion to cancel");
        await refresh();
      }
    } catch {
      toast.error("Could not cancel deletion. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <SectionCard
      title="Data retention & deletion"
      description="How long email bodies and logs are kept, plus export and account deletion."
      icon={DatabaseZap}
      className="mt-6 max-w-xl"
    >
      {state && !state.available ? (
        <p className="text-sm text-muted-foreground">
          Self-service retention and deletion are not available yet. Request export or deletion via
          the contact page referencing your account email.
        </p>
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="body-days">Email body retention (days)</Label>
                <Input
                  id="body-days"
                  type="number"
                  min={1}
                  max={90}
                  value={bodyDays}
                  onChange={(event) => setBodyDays(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="metadata-days">Log metadata retention (days)</Label>
                <Input
                  id="metadata-days"
                  type="number"
                  min={30}
                  max={730}
                  value={metadataDays}
                  onChange={(event) => setMetadataDays(event.target.value)}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Bodies (which can contain reset links and codes) are removed first; sender, recipient,
              subject and status metadata is kept longer for delivery proof. Removal happens on the
              scheduled purge, not instantly.
            </p>
            <div>
              <Button
                type="button"
                variant="outline"
                loading={busy === "save"}
                onClick={() => void handleSaveRetention()}
              >
                <Save aria-hidden="true" />
                Save retention
              </Button>
            </div>
          </div>

          <div className="grid gap-2 border-t border-border pt-5">
            <p className="text-sm font-medium">Export your data</p>
            <p className="text-sm text-muted-foreground">
              JSON export of domains, keys (metadata only), webhooks, email log, mailbox,
              suppressions and billing records. Secrets and key hashes are never exported.
            </p>
            <div>
              <Button
                type="button"
                variant="outline"
                loading={busy === "export"}
                onClick={() => void handleExport()}
              >
                <Download aria-hidden="true" />
                Download export
              </Button>
            </div>
          </div>

          <div className="grid gap-2 border-t border-border pt-5">
            <p className="text-sm font-medium">Delete account</p>
            {state?.deletion ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Deletion is scheduled for{" "}
                  {new Date(state.deletion.executeAfter).toLocaleDateString()}. Sending is disabled
                  until then. Export anything you need, or cancel to keep the account.
                </p>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    loading={busy === "cancel"}
                    onClick={() => void handleCancelDeletion()}
                  >
                    Cancel deletion
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Starts a 30-day grace period: sending stops immediately, and after 30 days your
                  domains, keys, webhooks, email log and mailbox are deleted. Billing records
                  required by law and hashed suppression records are retained. Type DELETE and your
                  account email ({accountEmail || "your sign-in email"}) to confirm.
                </p>
                <div className="grid gap-2">
                  <Label htmlFor="delete-phrase">Type DELETE</Label>
                  <Input
                    id="delete-phrase"
                    value={phrase}
                    onChange={(event) => setPhrase(event.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="delete-email">Account email</Label>
                  <Input
                    id="delete-email"
                    type="email"
                    value={confirmEmail}
                    onChange={(event) => setConfirmEmail(event.target.value)}
                    autoComplete="email"
                  />
                </div>
                <div>
                  <Button
                    type="button"
                    variant="destructive"
                    loading={busy === "delete"}
                    disabled={phrase.trim() !== "DELETE" || !confirmEmail.trim()}
                    onClick={() => void handleRequestDeletion()}
                  >
                    <Trash2 aria-hidden="true" />
                    Schedule account deletion
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
