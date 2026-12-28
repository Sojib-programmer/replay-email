import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { acceptEmail, domainHasVerificationRecord } from "./email-api.server";
import {
  WEBHOOK_EVENTS,
  buildComposeEmail,
  confirmedAccountEmail,
  generateApiKey,
  hashApiKey,
  randomToken,
  type ComposeEmailInput,
  type WebhookEvent,
} from "./email-api";

import { MAX_WEBHOOKS, isOwnWebhookHost } from "./webhook-ownership";
import { sendWebhookChallengeFor } from "./webhook-ownership.server";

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

/** SES auto-setup state for one owned domain. Automation off => honest
 *  manual state with ownership record only; on => provision (idempotent),
 *  exact DNS set incl. DKIM CNAMEs, live DKIM/MAIL FROM status. */
export async function domainSetupFor(userId: string, id: string) {
  const { data: domain } = await supabaseAdmin
    .from("domains")
    .select("id, name, verification_token, status")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!domain) throw new Error("Domain not found");
  const ownership = domain.status === "verified";
  const { automationReady, provisionSesIdentity } = await import("./ses-identity.server");
  const { dnsRecordsFor, identityState, missingStep, sendingUnlocked } =
    await import("./ses-identity");
  // Ownership first: never create an SES identity on our account for a
  // domain the caller has not proven they control.
  if (automationReady() && !ownership) {
    return {
      automation: true as const,
      domain: domain.name,
      ownership,
      dkim: false,
      mailFrom: false,
      unlocked: false,
      missing: "ownership",
      records: dnsRecordsFor(domain.name, domain.verification_token).filter(
        (r) => r.purpose === "ownership",
      ),
      error: null as string | null,
      errorDetail: null as string | null,
    };
  }
  if (!automationReady()) {
    return {
      automation: false as const,
      domain: domain.name,
      ownership,
      dkim: false,
      mailFrom: false,
      unlocked: ownership,
      missing: ownership ? null : "ownership",
      records: dnsRecordsFor(domain.name, domain.verification_token),
      error: null as string | null,
      errorDetail: null as string | null,
    };
  }
  const provisioned = await provisionSesIdentity(domain.name);
  const { formatSesError } = await import("./ses-identity.server");
  const detailText =
    "errorDetail" in provisioned && provisioned.errorDetail
      ? formatSesError(
          ("errorStep" in provisioned && provisioned.errorStep) || "CreateEmailIdentity",
          provisioned.errorDetail,
        )
      : null;
  if (!("ses" in provisioned) || !provisioned.ses) {
    return {
      automation: true as const,
      domain: domain.name,
      ownership,
      dkim: false,
      mailFrom: false,
      unlocked: false,
      missing: ownership ? "dkim" : "ownership",
      records: dnsRecordsFor(domain.name, domain.verification_token),
      error:
        detailText ??
        ("message" in provisioned && provisioned.message
          ? provisioned.message
          : "SES setup could not be completed yet. Try Check again shortly."),
      errorDetail: detailText,
    };
  }
  const state = identityState(ownership, provisioned.ses);
  return {
    automation: true as const,
    domain: domain.name,
    ownership,
    dkim: state.dkim,
    mailFrom: state.mailFrom,
    unlocked: sendingUnlocked(state),
    missing: missingStep(state),
    records: dnsRecordsFor(
      domain.name,
      domain.verification_token,
      provisioned.ses.dkimTokens,
      process.env["AWS_REGION"]?.trim() || "eu-north-1",
    ),
    error:
      provisioned.mailFromOk && provisioned.feedbackOk
        ? null
        : (detailText ??
          "SES identity created, but MAIL FROM or feedback setup needs another check."),
    errorDetail: detailText,
  };
}

export async function addDomainFor(userId: string, name: string) {
  const { data, error } = await supabaseAdmin
    .from("domains")
    .insert({ user_id: userId, name, verification_token: randomToken(16) })
    .select("id")
    .single();
  if (error?.code === "23505")
    return { ok: false as const, error: "You already added this domain." };
  if (error || !data) throw new Error("Could not add the domain");
  // Returns the ownership record only; the SES identity is provisioned
  // once ownership is verified (verifyDomainFor / domainSetupFor).
  const setup = await domainSetupFor(userId, data.id).catch(() => null);
  return { ok: true as const, id: data.id, setup };
}

export async function verifyDomainFor(userId: string, id: string) {
  const { data: domain } = await supabaseAdmin
    .from("domains")
    .select("id, name, verification_token, status")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!domain) throw new Error("Domain not found");
  if (domain.status === "verified")
    return { verified: true, setup: await domainSetupFor(userId, id).catch(() => null) };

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
  return { verified: true, setup: await domainSetupFor(userId, id).catch(() => null) };
}

/** Chosen verified domain owned by the user (latest verified by default). */
async function getVerifiedDomain(userId: string, domainId?: string) {
  let query = supabaseAdmin
    .from("domains")
    .select("name")
    .eq("user_id", userId)
    .eq("status", "verified");
  if (domainId) query = query.eq("id", domainId);
  const { data, error } = await query
    .order("verified_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { ok: false as const, error: "Could not check your sending domains." };
  if (!data)
    return {
      ok: false as const,
      error: "Verify a domain under Domains first, then send.",
    };
  return { ok: true as const, domain: data };
}

/** One test email: hello@<chosen verified domain, latest by default> to the
 *  signed-in user's own address. Goes through acceptEmail, so the
 *  verified-domain rule and trial cap apply exactly as for API sends.
 *  The recipient is read from the auth record, never from token claims,
 *  and only when that address is confirmed: an unproven address could
 *  belong to someone else. */
export async function sendTestEmailFor(userId: string, domainId?: string) {
  const { data: account, error: accountError } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (accountError) return { ok: false as const, error: "Could not check your account address." };
  const email = confirmedAccountEmail(account.user);
  if (!email)
    return {
      ok: false as const,
      error: "Confirm your account email address first, then send a test email.",
    };
  const found = await getVerifiedDomain(userId, domainId);
  if (!found.ok) return found;
  const domain = found.domain;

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

/** Dashboard Compose: <hello|enquiry|support>@<chosen verified domain>.
 *  Goes through acceptEmail, so verified-domain rule, suppression check,
 *  trial cap, rate limit and webhooks apply exactly as for API sends. */
export async function sendComposeEmailFor(userId: string, input: ComposeEmailInput) {
  const found = await getVerifiedDomain(userId, input.domainId);
  if (!found.ok) return found;
  const built = buildComposeEmail(found.domain.name, input);
  const result = await acceptEmail({ userId, keyId: null }, built);
  if (!result.ok) return { ok: false as const, error: result.message };
  return {
    ok: true as const,
    id: result.id,
    status: result.status,
    from: built.from,
    to: input.to,
  };
}

/** Secret is returned exactly once (create/rotate) and never listed:
 * the dashboard list query does not select it (21 Dec 2026 P2). */
export async function createWebhookFor(
  userId: string,
  url: string,
  events: readonly WebhookEvent[] = WEBHOOK_EVENTS,
) {
  const [{ data: domains, error: domainError }, { count, error: countError }] = await Promise.all([
    supabaseAdmin.from("domains").select("name").eq("user_id", userId).eq("status", "verified"),
    supabaseAdmin
      .from("webhooks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);
  if (domainError || countError) throw new Error("Could not create the webhook");
  if ((count ?? 0) >= MAX_WEBHOOKS)
    return { ok: false as const, error: `You can have at most ${MAX_WEBHOOKS} webhooks.` };
  // Events flow only once verified_at is set. A host under a domain the
  // account verified by DNS is already proven; others get a one-time code.
  const own = isOwnWebhookHost(
    url,
    (domains ?? []).map((d) => d.name),
  );
  const secret = `whsec_${randomToken(24)}`;
  const { data, error } = await supabaseAdmin
    .from("webhooks")
    .insert({
      user_id: userId,
      url,
      secret,
      events: [...events],
      verified_at: own ? new Date().toISOString() : null,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not create the webhook");
  const challenge = own
    ? { ok: true as const, verified: true }
    : await sendWebhookChallengeFor(userId, data.id);
  return {
    ok: true as const,
    id: data.id,
    secret,
    verified: challenge.ok && challenge.verified,
    challengeError: challenge.ok ? null : challenge.error,
  };
}

/** Rotates the signing secret; the old secret stops verifying at once.
 * Owner-scoped; new secret returned once. */
export async function rotateWebhookSecretFor(userId: string, id: string) {
  const secret = `whsec_${randomToken(24)}`;
  const { data, error } = await supabaseAdmin
    .from("webhooks")
    .update({ secret })
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  if (error || !data) throw new Error("Could not rotate the webhook secret");
  return { ok: true as const, id: data.id, secret };
}

/** AI diagnosis for one of the caller's own failed emails. Ownership and
 *  the failed-only rule are checked here, before any model call. */
export async function diagnoseEmailFailureFor(
  userId: string,
  emailId: string,
): Promise<import("./failure-diagnosis").DiagnosisResult> {
  const { data: email } = await supabaseAdmin
    .from("emails")
    .select("status, error, from_address, to_addresses, delivery_attempts")
    .eq("id", emailId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!email) return { ok: false, error: "Message not found." };
  const { diagnosisFacts, isDiagnosable } = await import("./failure-diagnosis");
  if (!isDiagnosable(email.status))
    return { ok: false, error: "Only failed, bounced or complained emails can be diagnosed." };
  const { diagnoseFailure } = await import("./failure-diagnosis.server");
  return diagnoseFailure(diagnosisFacts(email));
}
