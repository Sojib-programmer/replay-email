import { FlaskConical } from "lucide-react";
import { useState } from "react";

import { SectionCard } from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DRY_RUN_SAMPLE, dryRunPayload, type DryRunResult } from "@/lib/dry-run";

/** Validate an API payload + preview the webhook shape. Sends nothing. */
export function DryRunTester({ verifiedDomains }: { verifiedDomains: string[] }) {
  const [raw, setRaw] = useState(DRY_RUN_SAMPLE);
  const [result, setResult] = useState<DryRunResult | null>(null);
  return (
    <SectionCard
      title="Dry-run payload tester"
      description="Check a POST /api/public/emails payload before DNS is ready. Nothing is sent and no quota is used."
      icon={FlaskConical}
      className="mt-6"
    >
      <Label htmlFor="dry-run-payload">Payload JSON</Label>
      <Textarea
        id="dry-run-payload"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        rows={8}
        spellCheck={false}
        className="mt-2 font-mono text-xs"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => setResult(dryRunPayload(raw, verifiedDomains))}>
          Validate payload (dry run)
        </Button>
        <p className="text-xs text-muted-foreground">
          No shared sandbox domain: real sends still need your verified domain.
        </p>
      </div>
      <div aria-live="polite">
        {result ? (
          result.ok ? (
            <div className="mt-4 grid gap-2 text-sm">
              <p className="font-semibold text-success">
                Payload valid — {result.recipients} recipient{result.recipients === 1 ? "" : "s"}.
              </p>
              {result.warnings.map((w) => (
                <p key={w} className="text-warning">{w}</p>
              ))}
              <p className="text-muted-foreground">Webhook event shape your endpoint would receive:</p>
              <pre className="overflow-x-auto rounded-xl bg-muted p-3 font-mono text-xs">
                {JSON.stringify(result.webhookTestEvent, null, 2)}
              </pre>
            </div>
          ) : (
            <ul className="mt-4 grid list-disc gap-1 pl-5 text-sm text-destructive">
              {result.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )
        ) : null}
      </div>
    </SectionCard>
  );
}
