import { z } from "zod";

/** AI failure diagnosis rules (pure; the model call is in
 *  failure-diagnosis.server.ts). Runs only on a user's click, only for
 *  mail that actually failed, and never sends a full recipient address,
 *  the subject or the body to the model. */
export const DIAGNOSABLE_STATUSES = ["failed", "bounced", "complained"] as const;

export function isDiagnosable(status: string): boolean {
  return (DIAGNOSABLE_STATUSES as readonly string[]).includes(status.toLowerCase());
}

export const MAX_ERROR_CHARS = 1200;
const MAX_RECIPIENT_DOMAINS = 5;

/** Keep the domain (needed to reason about the receiver), drop the mailbox name. */
export function redactAddresses(text: string): string {
  return text.replace(/[A-Z0-9._%+-]+@([A-Z0-9-]+(?:\.[A-Z0-9-]+)+)/gi, "[address]@$1");
}

function domainOf(address: string): string | null {
  const match = /@([A-Z0-9-]+(?:\.[A-Z0-9-]+)+)/i.exec(address);
  return match?.[1]?.toLowerCase() ?? null;
}

export type DiagnosisFacts = {
  status: string;
  error: string | null;
  senderDomain: string | null;
  recipientDomains: string[];
  attempts: number;
};

export function diagnosisFacts(email: {
  status: string;
  error: string | null;
  from_address: string;
  to_addresses: readonly string[];
  delivery_attempts: number;
}): DiagnosisFacts {
  const domains = new Set<string>();
  for (const address of email.to_addresses) {
    const domain = domainOf(address);
    if (domain) domains.add(domain);
  }
  const error = email.error?.trim();
  return {
    status: email.status.toLowerCase(),
    error: error ? redactAddresses(error).slice(0, MAX_ERROR_CHARS) : null,
    senderDomain: domainOf(email.from_address),
    recipientDomains: [...domains].slice(0, MAX_RECIPIENT_DOMAINS),
    attempts: email.delivery_attempts,
  };
}

export const DIAGNOSIS_SEVERITIES = ["temporary", "permanent", "reputation"] as const;

export const diagnosisSchema = z.object({
  cause: z.string().trim().min(1).max(700),
  fix: z.string().trim().min(1).max(900),
  severity: z.enum(DIAGNOSIS_SEVERITIES),
  retry: z.boolean(),
});
export type Diagnosis = z.infer<typeof diagnosisSchema>;

/** Strict structured-output schema matching diagnosisSchema. */
export const DIAGNOSIS_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["cause", "fix", "severity", "retry"],
  properties: {
    cause: { type: "string", description: "Plain-English root cause, at most 3 sentences." },
    fix: { type: "string", description: "The specific next step for the sender, at most 4 sentences." },
    severity: { type: "string", enum: [...DIAGNOSIS_SEVERITIES] },
    retry: { type: "boolean", description: "True only if sending the same email again later can succeed." },
  },
} as const;

export const SEVERITY_LABEL: Record<Diagnosis["severity"], string> = {
  temporary: "Temporary",
  permanent: "Permanent",
  reputation: "Reputation risk",
};

export type DiagnosisResult = { ok: true; diagnosis: Diagnosis } | { ok: false; error: string };
