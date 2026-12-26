import { GatewayError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";

import {
  DIAGNOSIS_JSON_SCHEMA,
  diagnosisSchema,
  type DiagnosisFacts,
  type DiagnosisResult,
} from "./failure-diagnosis";

const INSTRUCTIONS = `You diagnose failed transactional email for developers using Replay, an email API that delivers through Amazon SES with DKIM and a custom MAIL FROM subdomain (mail.<domain>) on the customer's verified domain.
You get the delivery status, the recorded provider or receiving-server error (mailbox names redacted), the sender domain, recipient domains and the attempt count.
Explain the most likely root cause in plain English and give the specific next step. Quote the SMTP or enhanced status code when the error contains one.
Use only the facts given. If the error is missing or too vague to be sure, say what is unknown and name the first thing to check; never invent DNS values, codes or receiver policies.
severity: "temporary" for deferrals, throttling, greylisting or provider outages; "permanent" for invalid mailboxes, rejected content or policy blocks; "reputation" for spam complaints and blocklist or sender-reputation problems.
retry is true only when sending the same email again later can succeed without any change.`;

/** One on-demand model call. Streams to completion on the server so a
 *  slow answer cannot outlast the request; returns a plain DTO. */
export async function diagnoseFailure(facts: DiagnosisFacts): Promise<DiagnosisResult> {
  let text = "";
  let completed = false;
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content: JSON.stringify(facts) }],
      reasoning: { effort: "low" },
      text: {
        format: {
          type: "json_schema",
          name: "email_failure_diagnosis",
          schema: DIAGNOSIS_JSON_SCHEMA,
          strict: true,
        },
      },
    });
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.completed") completed = true;
    }
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("failure diagnosis: gateway error", error.code, error.httpStatus, error.ids);
      if (error.remote?.code === "content_filter")
        return { ok: false, error: "This error could not be diagnosed." };
      if (error instanceof RateLimitError)
        return { ok: false, error: "Diagnosis is busy right now. Try again in a minute." };
      return { ok: false, error: "Diagnosis is unavailable right now. The recorded error is shown above." };
    }
    throw error;
  }
  if (!completed) return { ok: false, error: "The diagnosis did not finish. Try again." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "The diagnosis came back unreadable. Try again." };
  }
  const parsed = diagnosisSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "The diagnosis came back unreadable. Try again." };
  return { ok: true, diagnosis: parsed.data };
}
