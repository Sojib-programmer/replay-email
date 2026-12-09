import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { domainHasVerificationRecord } from "./email-api.server";
import { generateApiKey, hashApiKey, randomToken } from "./email-api";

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

export async function createWebhookFor(userId: string, url: string) {
  const { error } = await supabaseAdmin
    .from("webhooks")
    .insert({ user_id: userId, url, secret: `whsec_${randomToken(24)}` });
  if (error) throw new Error("Could not create the webhook");
  return { ok: true as const };
}
