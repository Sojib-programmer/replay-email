import {
  createIdentityPayload,
  feedbackPayload,
  identityState,
  mailFromPayload,
  missingStep,
  normalizeDomain,
  parseIdentityStatus,
  sendingUnlocked,
  type SesIdentityStatus,
} from "./ses-identity";
import { sesConfig, type SesConfig, type SesEnv } from "./ses.server";

/** SES identity automation. Default OFF.
 * On only when AWS_SES_AUTOMATION_ENABLED=1, AWS_SES_SNS_TOPIC_ARN is set,
 * and a scoped IAM key is present. Preferred key env (separate user, see
 * docs/ses-automation.md): AWS_SES_AUTOMATION_ACCESS_KEY_ID /
 * AWS_SES_AUTOMATION_SECRET_ACCESS_KEY. Falls back to the main SES key only
 * if the operator widened that user; the current send-only key will fail
 * honestly with ses_identity_failed, never silently. */
export type SesIdentityEnv = SesEnv & {
  AWS_SES_AUTOMATION_ENABLED?: string;
  AWS_SES_SNS_TOPIC_ARN?: string;
  AWS_SES_AUTOMATION_ACCESS_KEY_ID?: string;
  AWS_SES_AUTOMATION_SECRET_ACCESS_KEY?: string;
};

export function automationConfig(env: SesIdentityEnv = process.env): SesConfig | null {
  const scoped =
    env.AWS_SES_AUTOMATION_ACCESS_KEY_ID && env.AWS_SES_AUTOMATION_SECRET_ACCESS_KEY
      ? sesConfig({
          ...(env.AWS_REGION ? { AWS_REGION: env.AWS_REGION } : {}),
          AWS_ACCESS_KEY_ID: env.AWS_SES_AUTOMATION_ACCESS_KEY_ID,
          AWS_SECRET_ACCESS_KEY: env.AWS_SES_AUTOMATION_SECRET_ACCESS_KEY,
        })
      : null;
  return scoped ?? sesConfig(env);
}

export function automationReady(env: SesIdentityEnv = process.env) {
  return Boolean(
    automationConfig(env) &&
    env.AWS_SES_AUTOMATION_ENABLED === "1" &&
    env.AWS_SES_SNS_TOPIC_ARN?.startsWith("arn:aws:sns:"),
  );
}

async function signed(
  env: SesIdentityEnv,
  method: string,
  path: string,
  body?: unknown,
  fetchFn: typeof fetch = fetch,
) {
  const c = automationConfig(env)!;
  const payload = body ? JSON.stringify(body) : "";
  const host = `email.${c.region}.amazonaws.com`;
  const amz = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const hex = (b: ArrayBuffer) =>
    [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const sha = async (s: string) =>
    hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const canon = [
    method,
    path,
    "",
    `content-type:application/json\nhost:${host}\nx-amz-date:${amz}\n`,
    "content-type;host;x-amz-date",
    await sha(payload),
  ].join("\n");
  const scope = `${amz.slice(0, 8)}/${c.region}/ses/aws4_request`;
  const sts = ["AWS4-HMAC-SHA256", amz, scope, await sha(canon)].join("\n");
  let key: ArrayBuffer | Uint8Array = new TextEncoder().encode(`AWS4${c.secretAccessKey}`);
  for (const p of [amz.slice(0, 8), c.region, "ses", "aws4_request"]) {
    const k = await crypto.subtle.importKey(
      "raw",
      key as BufferSource,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    key = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(p));
  }
  const k = await crypto.subtle.importKey(
    "raw",
    key as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(sts)));
  const res = await fetchFn(`https://${host}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-amz-date": amz,
      authorization: `AWS4-HMAC-SHA256 Credential=${c.accessKeyId}/${scope}, SignedHeaders=content-type;host;x-amz-date, Signature=${sig}`,
    },
    ...(payload ? { body: payload } : {}),
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

export type SesErrorDetail = { status: number; type: string | null; message: string };

/** Safe SES error detail for the dashboard: HTTP status + AWS error
 *  type/message only. Never credentials; key-shaped strings redacted. */
export function sesErrorDetail(status: number, json: unknown): SesErrorDetail {
  const j = (json ?? {}) as Record<string, unknown>;
  const rawType = j["__type"] ?? j["type"] ?? j["code"] ?? j["Code"];
  const rawMessage = j["message"] ?? j["Message"] ?? j["errorMessage"];
  const clean = (v: unknown) =>
    typeof v === "string"
      ? v.replace(/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, "[redacted]").slice(0, 500)
      : null;
  return {
    status,
    type: clean(rawType),
    message: clean(rawMessage) ?? "SES returned no error message.",
  };
}

export function formatSesError(step: string, detail: SesErrorDetail): string {
  return `SES ${step} failed (${detail.status}${detail.type ? ` ${detail.type}` : ""}): ${detail.message}`;
}

export type ProvisionResult =
  | {
      ok: false;
      name: string;
      message?: string;
      status?: number;
      errorDetail?: SesErrorDetail;
    }
  | {
      ok: boolean;
      domain: string;
      identityStatus: number;
      mailFromOk: boolean;
      feedbackOk: boolean;
      ses: SesIdentityStatus | null;
      errorDetail?: SesErrorDetail;
      errorStep?: string;
    };

/** SES signals an existing identity as 409, or as 400 with an
 *  already-exist type/message (seen live: "Email identity
 *  tx.artefector.com already exist."). Both mean: continue idempotently.
 *  A 400 for any other reason still fails honestly. */
export function isExistingIdentity(status: number, json: unknown): boolean {
  if (status === 409) return true;
  if (status !== 400) return false;
  const detail = sesErrorDetail(status, json);
  return /already\s*exist/i.test(`${detail.type ?? ""} ${detail.message}`);
}

/** Idempotent: existing identity (409, or 400 already-exist) is fetched,
 *  MAIL FROM + feedback are re-asserted, DKIM tokens/status returned. */
export async function provisionSesIdentity(
  domainRaw: string,
  env: SesIdentityEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<ProvisionResult> {
  const domain = normalizeDomain(domainRaw);
  if (!domain) return { ok: false, name: "domain_invalid" };
  if (!automationReady(env))
    return {
      ok: false,
      name: "automation_not_configured",
      message: "SES automation off or SNS topic missing; manual onboarding.",
    };
  try {
    const id = await signed(
      env,
      "POST",
      "/v2/email/identities",
      createIdentityPayload(domain),
      fetchFn,
    );
    if (!id.ok && !isExistingIdentity(id.status, id.json)) {
      const errorDetail = sesErrorDetail(id.status, id.json);
      console.error("SES CreateEmailIdentity failed", errorDetail);
      return {
        ok: false,
        name: "ses_identity_failed",
        status: id.status,
        errorDetail,
        message: formatSesError("CreateEmailIdentity", errorDetail),
      };
    }
    const mf = await signed(
      env,
      "PUT",
      `/v2/email/identities/${domain}/mail-from`,
      mailFromPayload(domain),
      fetchFn,
    );
    const fb = await signed(
      env,
      "PUT",
      `/v2/email/identities/${domain}/feedback`,
      feedbackPayload(env.AWS_SES_SNS_TOPIC_ARN!),
      fetchFn,
    );
    const got = await getSesIdentityDetailed(domain, env, fetchFn);
    const ses = got.ses;
    const failed = !mf.ok
      ? { step: "PutEmailIdentityMailFromAttributes", detail: sesErrorDetail(mf.status, mf.json) }
      : !fb.ok
        ? { step: "PutEmailIdentityFeedbackAttributes", detail: sesErrorDetail(fb.status, fb.json) }
        : !ses && got.errorDetail
          ? { step: "GetEmailIdentity", detail: got.errorDetail }
          : null;
    if (failed) console.error(`SES ${failed.step} failed`, failed.detail);
    return {
      ok: mf.ok && fb.ok && Boolean(ses),
      domain,
      identityStatus: id.status,
      mailFromOk: mf.ok,
      feedbackOk: fb.ok,
      ses,
      ...(failed ? { errorDetail: failed.detail, errorStep: failed.step } : {}),
    };
  } catch (error) {
    console.error("SES provision failed", error instanceof Error ? error.message : error);
    return { ok: false, name: "ses_unreachable" };
  }
}

/** Live SES status, or null when no identity exists / automation off /
 *  SES unreachable. Callers treat null as legacy behaviour, never a lock. */
export async function getSesIdentityDetailed(
  domainRaw: string,
  env: SesIdentityEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<{ ses: SesIdentityStatus | null; errorDetail?: SesErrorDetail }> {
  const domain = normalizeDomain(domainRaw);
  if (!domain || !automationReady(env)) return { ses: null };
  try {
    const res = await signed(env, "GET", `/v2/email/identities/${domain}`, undefined, fetchFn);
    if (!res.ok) return { ses: null, errorDetail: sesErrorDetail(res.status, res.json) };
    return { ses: parseIdentityStatus(res.json) };
  } catch {
    return { ses: null };
  }
}

export async function getSesIdentity(
  domainRaw: string,
  env: SesIdentityEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<SesIdentityStatus | null> {
  return (await getSesIdentityDetailed(domainRaw, env, fetchFn)).ses;
}

/* Unlock-gate cache: unlocked 5 min, locked 30 s, per domain. */
const gateCache = new Map<string, { unlocked: boolean; missing: string | null; at: number }>();

/** acceptEmail gate. Automation off, no SES identity (legacy/manual or
 *  Postal domain), or SES unreachable => allowed, current behaviour.
 *  Identity exists but DKIM/MAIL FROM not SUCCESS => locked with the
 *  missing step, so a new domain cannot send unauthenticated. */
export async function sesSendingGate(
  domain: string,
  env: SesIdentityEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<{ allowed: boolean; missing: string | null }> {
  if (!automationReady(env)) return { allowed: true, missing: null };
  const cached = gateCache.get(domain);
  const ttl = cached?.unlocked ? 300_000 : 30_000;
  if (cached && Date.now() - cached.at < ttl)
    return { allowed: cached.unlocked, missing: cached.missing };
  const ses = await getSesIdentity(domain, env, fetchFn);
  if (!ses) return { allowed: true, missing: null };
  const state = identityState(true, ses); // ownership proven by verified domain row
  const unlocked = sendingUnlocked(state);
  const missing = missingStep(state);
  gateCache.set(domain, { unlocked, missing, at: Date.now() });
  return { allowed: unlocked, missing };
}
