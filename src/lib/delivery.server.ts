import type { SendEmailInput } from "./email-api";
import { sendViaPostal, type PostalEnv } from "./postal.server";
import { sendViaSes, type SesEnv } from "./ses.server";

/**
 * Delivery provider selection, in order:
 *   1. Amazon SES   — when AWS_REGION / AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY are set
 *   2. Postal       — when POSTAL_API_URL / POSTAL_SERVER_API_KEY are set
 *   3. Neither      — email stays honestly "queued", never a fake "sent"
 */

export type DeliveryEnv = SesEnv & PostalEnv;

export type DeliveryResult =
  | { configured: false }
  | { configured: true; ok: true; provider: "ses" | "postal"; providerId: string | null }
  | { configured: true; ok: false; provider: "ses" | "postal"; error: string };

export async function deliverEmail(
  input: SendEmailInput,
  env: DeliveryEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<DeliveryResult> {
  const ses = await sendViaSes(input, env, fetchFn);
  if (ses.configured) return { ...ses, provider: "ses" };

  const postal = await sendViaPostal(input, env, fetchFn);
  if (postal.configured) return { ...postal, provider: "postal" };

  return { configured: false };
}
