import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { diagnoseEmailFailure } from "@/lib/dashboard.functions";
import { SEVERITY_LABEL, isDiagnosable } from "@/lib/failure-diagnosis";

/** Recorded error plus an on-demand AI explanation. Nothing is sent to
 *  the model until the button is pressed; one answer is kept per email
 *  for the session so reopening it does not ask again. */
export function FailureDiagnosis({
  emailId,
  status,
  error,
}: {
  emailId: string;
  status: string;
  error: string | null;
}) {
  const diagnose = useServerFn(diagnoseEmailFailure);
  const query = useQuery({
    queryKey: ["email-diagnosis", emailId],
    queryFn: () => diagnose({ data: { id: emailId } }),
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  if (!isDiagnosable(status)) return null;
  const result = query.data;
  return (
    <section aria-label="Failure diagnosis" className="grid gap-3 rounded-xl border bg-muted/30 p-4 text-sm">
      <div>
        <h3 className="font-medium">Why this email {status.toLowerCase()}</h3>
        {error ? (
          <pre className="mt-2 rounded-lg border bg-background/60 p-3 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">
            {error}
          </pre>
        ) : (
          <p className="mt-1 text-muted-foreground">No error detail was recorded for this message.</p>
        )}
      </div>
      {result?.ok ? (
        <div className="grid gap-3" aria-live="polite">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {SEVERITY_LABEL[result.diagnosis.severity]} ·{" "}
            {result.diagnosis.retry ? "Retrying can work" : "Retrying unchanged will not help"}
          </p>
          <div>
            <h4 className="font-medium">Likely cause</h4>
            <p className="mt-1 leading-relaxed text-muted-foreground">{result.diagnosis.cause}</p>
          </div>
          <div>
            <h4 className="font-medium">What to do</h4>
            <p className="mt-1 leading-relaxed text-muted-foreground">{result.diagnosis.fix}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            AI-generated from the recorded error. Check it against the error above before changing DNS.
          </p>
        </div>
      ) : (
        <div className="grid gap-2">
          {result && !result.ok ? (
            <p role="alert" className="text-destructive">
              {result.error}
            </p>
          ) : null}
          {query.isError ? (
            <p role="alert" className="text-destructive">
              Could not get a diagnosis. Try again.
            </p>
          ) : null}
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              <Sparkles aria-hidden="true" />
              {query.isFetching ? "Diagnosing…" : "Diagnose failure"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Sends the error, status and domains to AI. Recipient names, subject and body are not sent.
          </p>
        </div>
      )}
    </section>
  );
}
