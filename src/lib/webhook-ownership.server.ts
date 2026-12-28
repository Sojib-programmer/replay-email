import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { hashApiKey, randomToken, signWebhook } from "./email-api";
import { assertPublicWebhookUrl, createDohResolver } from "./ssrf";
import {
  CHALLENGE_EVENT,
  CHALLENGE_TTL_MS,
  MAX_CHALLENGES_PER_HOUR,
  isChallengeReply,
} from "./webhook-ownership";

const MAX_REPLY_BYTES = 1024;

export type ChallengeResult = { ok: true; verified: boolean } | { ok: false; error: string };

/** Reads at most MAX_REPLY_BYTES: the endpoint is not trusted yet. */
async function readReply(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_REPLY_BYTES) {
      await reader.cancel();
      return "";
    }
    text += decoder.decode(value, { stream: true });
  }
}

async function markVerified(userId: string, webhookId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("webhooks")
    .update({ verified_at: new Date().toISOString() })
    .eq("id", webhookId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  return Boolean(data);
}

/** Posts one signed one-time code, never retried. The code is never returned
 *  to the caller: it can only be learned at the endpoint. */
export async function sendWebhookChallengeFor(
  userId: string,
  webhookId: string,
): Promise<ChallengeResult> {
  const { data: hook } = await supabaseAdmin
    .from("webhooks")
    .select("id, url, secret, verified_at")
    .eq("id", webhookId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!hook) return { ok: false, error: "Webhook not found." };
  if (hook.verified_at) return { ok: true, verified: true };

  const code = randomToken(16);
  const { data: claimed, error } = await supabaseAdmin.rpc("replay_claim_webhook_challenge", {
    p_user: userId,
    p_webhook: hook.id,
    p_code_hash: await hashApiKey(code),
    p_max: MAX_CHALLENGES_PER_HOUR,
  });
  if (error) return { ok: false, error: "Could not send the confirmation code." };
  if (!claimed)
    return { ok: false, error: "Too many confirmation codes this hour. Try again later." };

  try {
    await assertPublicWebhookUrl(hook.url, createDohResolver());
    const body = JSON.stringify({ type: CHALLENGE_EVENT, challenge: code });
    const timestamp = Math.floor(Date.now() / 1000);
    const response = await fetch(hook.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "replay-timestamp": String(timestamp),
        "replay-signature": await signWebhook(hook.secret, timestamp, body),
      },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok && isChallengeReply(await readReply(response), code))
      return { ok: true, verified: await markVerified(userId, hook.id) };
  } catch (cause) {
    console.error(`[webhook] challenge to ${hook.id} failed`, cause);
    return { ok: false, error: "Could not reach that endpoint. Check the URL, then resend." };
  }
  return { ok: true, verified: false };
}

/** Confirms with the code the customer read in their endpoint's log. */
export async function confirmWebhookFor(
  userId: string,
  webhookId: string,
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data } = await supabaseAdmin
    .from("webhook_challenges")
    .select("id")
    .eq("user_id", userId)
    .eq("webhook_id", webhookId)
    .eq("code_hash", await hashApiKey(code))
    .gte("created_at", new Date(Date.now() - CHALLENGE_TTL_MS).toISOString())
    .limit(1);
  if (!data?.length) return { ok: false, error: "That code is wrong or has expired." };
  return (await markVerified(userId, webhookId))
    ? { ok: true }
    : { ok: false, error: "Webhook not found." };
}
