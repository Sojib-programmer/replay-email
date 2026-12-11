import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { acceptEmail, domainHasVerificationRecord } from "./email-api.server";
import {
  WEBHOOK_EVENTS,
  generateApiKey,
  hashApiKey,
  randomToken,
  type WebhookEvent,
} from "./email-api";

// Every helper here takes the user id verified by requireSupabaseAuth and scopes its write to it.

export async function createApiKeyFor(userId: string, name: string) {
  const key = generateApiKey();
  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .insert({ user_id: userId, name, key_prefix: key.slice(0, 9), key_hash: await hashApiKey(key) })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not create the API key");
  return { id: data.id, key };
}

export async function addDomainFor(userId: string, name: string) {
  const { error } = await supabaseAdmin
    .from("domains")
    .insert({ user_id: userId, name, verification_token: randomToken(16) });
  if (error?.code === "23505")
    return { ok: false as const, error: "You already added this domain." };
  if (error) throw new Error("Could not add the domain");
  return { ok: true as const };
}

export async function verifyDomainFor(userId: string, id: string) {
  const { data: domain } = await supabaseAdmin
    .from("domains")
    .select("id, name, verification_token, status")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!domain) throw new Error("Domain not found");
  if (domain.status === "verified") return { verified: true };

  let found = false;
  try {
    found = await domainHasVerificationRecord(domain.name, domain.verification_token);
  } catch (error) {
    console.error(error);
    return { verified: false, error: "DNS lookup is unavailable right now. Try again shortly." };
  }
  if (!found) return { verified: false };

  await supabaseAdmin
    .from("domains")
    .update({ status: "verified", verified_at: new Date().toISOString() })
    .eq("id", domain.id);
  return { verified: true };
}

/** One test email: hello@<chosen verified domain, latest by default> to the
 *  signed-in user's own address. Goes through acceptEmail, so the
 *  verified-domain rule and trial cap apply exactly as for API sends. */
export async function sendTestEmailFor(
  userId: string,
  email: string | undefined,
  domainId?: string,
) {
  if (!email) return { ok: false as const, error: "Your account has no email address." };
  let query = supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", userId)
    .eq("status", "verified");
  if (domainId) query = query.eq("id", domainId);
  const { data: domain, error } = await query
    .order("verified_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { ok: false as const, error: "Could not check your sending domains." };
  if (!domain)
    return {
      ok: false as const,
      error: "Verify a domain under Domains first, then send a test.",
    };

  const result = await acceptEmail(
    { userId, keyId: null },
    {
      from: `hello@${domain.name}`,
      to: [email],
      subject: "Your Replay test email",
      text: `This is a test email from Replay, sent from hello@${domain.name} to your account address. If you can read this, your sending setup works.`,
      html: `<p>This is a test email from <strong>Replay</strong>, sent from hello@${domain.name} to your account address.</p><p>If you can read this, your sending setup works.</p>`,
    },
  );
  if (!result.ok) return { ok: false as const, error: result.message };
  return { ok: true as const, id: result.id, status: result.status, to: email };
}

export async function createWebhookFor(
  userId: string,
  url: string,
  events: readonly WebhookEvent[] = WEBHOOK_EVENTS,
) {
  const { error } = await supabaseAdmin
    .from("webhooks")
    .insert({ user_id: userId, url, secret: `whsec_${randomToken(24)}`, events: [...events] });
  if (error) throw new Error("Could not create the webhook");
  return { ok: true as const };
}
