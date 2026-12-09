import type { SendEmailInput } from "./email-api";

/**
 * Postal (self-hosted, https://postalserver.io) delivery engine.
 * Server-only: the server API key must never reach browser code.
 * Configured via Lovable Secrets:
 *   POSTAL_API_URL        e.g. https://postal.replay.email
 *   POSTAL_SERVER_API_KEY Postal server credential (API type)
 * Unconfigured = honest queued behaviour, never a fake "sent".
 */

export type PostalEnv = {
  POSTAL_API_URL?: string;
  POSTAL_SERVER_API_KEY?: string;
};

export type PostalResult =
  | { configured: false }
  | { configured: true; ok: true; providerId: string | null }
  | { configured: true; ok: false; error: string };

export function postalConfig(
  env: PostalEnv = process.env,
): { apiUrl: string; apiKey: string } | null {
  const apiUrl = env.POSTAL_API_URL?.trim().replace(/\/+$/, "");
  const apiKey = env.POSTAL_SERVER_API_KEY?.trim();
  if (!apiUrl || !apiKey) return null;
  try {
    const url = new URL(apiUrl);
    if (url.protocol !== "https:" && url.hostname !== "localhost") return null;
  } catch {
    return null;
  }
  return { apiUrl, apiKey };
}

export function isPostalConfigured(env: PostalEnv = process.env): boolean {
  return postalConfig(env) !== null;
}

/** Maps Replay's send shape to Postal's /api/v1/send/message payload. */
export function buildPostalPayload(input: SendEmailInput) {
  return {
    to: input.to,
    ...(input.cc?.length ? { cc: input.cc } : {}),
    ...(input.bcc?.length ? { bcc: input.bcc } : {}),
    from: input.from,
    ...(input.reply_to ? { reply_to: input.reply_to } : {}),
    subject: input.subject,
    ...(input.html ? { html_body: input.html } : {}),
    ...(input.text ? { plain_body: input.text } : {}),
    tag: "replay",
  };
}

type PostalResponse = {
  status?: string;
  data?: {
    message_id?: string | null;
    messages?: Record<string, { id?: number; token?: string }>;
    code?: string;
    message?: string;
  };
};

export async function sendViaPostal(
  input: SendEmailInput,
  env: PostalEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<PostalResult> {
  const config = postalConfig(env);
  if (!config) return { configured: false };

  let response: Response;
  try {
    response = await fetchFn(`${config.apiUrl}/api/v1/send/message`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-server-api-key": config.apiKey,
      },
      body: JSON.stringify(buildPostalPayload(input)),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    return {
      configured: true,
      ok: false,
      error: `Postal unreachable: ${error instanceof Error ? error.message : String(error)}`,
    };
  }

  let payload: PostalResponse = {};
  try {
    payload = (await response.json()) as PostalResponse;
  } catch {
    return { configured: true, ok: false, error: `Postal returned non-JSON [${response.status}]` };
  }

  // Postal returns HTTP 200 with status:"success" | "error" | "parameter-error".
  if (!response.ok || payload.status !== "success") {
    const detail =
      payload.data?.message ?? payload.data?.code ?? payload.status ?? `HTTP ${response.status}`;
    return { configured: true, ok: false, error: `Postal rejected the email: ${detail}` };
  }

  const firstMessage = Object.values(payload.data?.messages ?? {})[0];
  const providerId =
    payload.data?.message_id ?? (firstMessage?.id != null ? String(firstMessage.id) : null);
  return { configured: true, ok: true, providerId };
}
