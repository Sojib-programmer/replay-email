import { isSenderAllowed, recipientCount, sendEmailSchema } from "@/lib/email-api";

/**
 * Dry-run payload tester: validates an API payload exactly as the send
 * schema would, without sending anything, minting a key, or touching a
 * shared sandbox domain. Pure — safe to run in the browser.
 */
export type DryRunResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
  recipients: number;
  webhookTestEvent: Record<string, unknown> | null;
};

export function dryRunPayload(
  raw: string,
  verifiedDomains: readonly string[] = [],
): DryRunResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      errors: ["Payload is not valid JSON."],
      warnings: [],
      recipients: 0,
      webhookTestEvent: null,
    };
  }
  const result = sendEmailSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map(
        (i) => `${i.path.join(".") || "payload"}: ${i.message}`,
      ),
      warnings: [],
      recipients: 0,
      webhookTestEvent: null,
    };
  }
  const warnings: string[] = [];
  if (verifiedDomains.length === 0) {
    warnings.push(
      "No verified domain yet: this payload is well-formed, but a real send needs a verified sending domain first.",
    );
  } else if (!isSenderAllowed(result.data.from, verifiedDomains)) {
    warnings.push(
      `From domain is not one of your verified domains (${verifiedDomains.join(", ")}); a real send would be rejected.`,
    );
  }
  return {
    ok: true,
    errors: [],
    warnings,
    recipients: recipientCount(result.data),
    webhookTestEvent: {
      id: "evt_dry_run",
      type: "email.delivered",
      test: true,
      data: {
        email_id: "dry-run",
        from: result.data.from,
        to: result.data.to,
        subject: result.data.subject,
        status: "delivered",
      },
      note: "Sample shape only. Test events must never fulfil an order or mark anything paid.",
    },
  };
}

export const DRY_RUN_SAMPLE = JSON.stringify(
  {
    from: "hello@your-domain.com",
    to: ["you@example.com"],
    subject: "Your verification code",
    text: "Your code is 123456. It expires in 10 minutes.",
  },
  null,
  2,
);
