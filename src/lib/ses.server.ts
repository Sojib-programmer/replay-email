import type { SendEmailInput } from "./email-api";

/**
 * Amazon SES (v2 API) delivery engine + SNS event intake.
 * Server-only: AWS credentials must never reach browser code.
 * Configured via Lovable Secrets (names only):
 *   AWS_REGION            e.g. eu-north-1
 *   AWS_ACCESS_KEY_ID
 *   AWS_SECRET_ACCESS_KEY
 * Unconfigured = fall through to Postal / honest queued, never a fake "sent".
 * No AWS SDK dependency: SigV4 signing is done with WebCrypto.
 */

export type SesEnv = {
  AWS_REGION?: string;
  AWS_ACCESS_KEY_ID?: string;
  AWS_SECRET_ACCESS_KEY?: string;
};

export type SesResult =
  | { configured: false }
  | { configured: true; ok: true; providerId: string | null }
  | { configured: true; ok: false; error: string };

export type SesConfig = { region: string; accessKeyId: string; secretAccessKey: string };

const REGION = /^[a-z]{2}(-[a-z]+)+-\d$/;

export function sesConfig(env: SesEnv = process.env): SesConfig | null {
  const region = env.AWS_REGION?.trim();
  const accessKeyId = env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!region || !REGION.test(region) || !accessKeyId || !secretAccessKey) return null;
  return { region, accessKeyId, secretAccessKey };
}

export function isSesConfigured(env: SesEnv = process.env): boolean {
  return sesConfig(env) !== null;
}

/** Maps Replay's send shape to the SES v2 SendEmail payload. */
export function buildSesPayload(input: SendEmailInput) {
  return {
    FromEmailAddress: input.from,
    Destination: {
      ToAddresses: input.to,
      ...(input.cc?.length ? { CcAddresses: input.cc } : {}),
      ...(input.bcc?.length ? { BccAddresses: input.bcc } : {}),
    },
    ...(input.reply_to ? { ReplyToAddresses: [input.reply_to] } : {}),
    Content: {
      Simple: {
        Subject: { Data: input.subject, Charset: "UTF-8" },
        Body: {
          ...(input.html ? { Html: { Data: input.html, Charset: "UTF-8" } } : {}),
          ...(input.text ? { Text: { Data: input.text, Charset: "UTF-8" } } : {}),
        },
      },
    },
    EmailTags: [{ Name: "replay", Value: "1" }],
  };
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(data: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)));
}

async function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    key as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data));
}

/** SigV4-signs an SES v2 request. Exported for tests; `now` is injectable. */
export async function signSesRequest(
  config: SesConfig,
  body: string,
  now: Date = new Date(),
): Promise<{ url: string; headers: Record<string, string> }> {
  const host = `email.${config.region}.amazonaws.com`;
  const path = "/v2/email/outbound-emails";
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const canonicalRequest = [
    "POST",
    path,
    "",
    `content-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n`,
    "content-type;host;x-amz-date",
    await sha256Hex(body),
  ].join("\n");

  const scope = `${dateStamp}/${config.region}/ses/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonicalRequest)].join(
    "\n",
  );

  let key: ArrayBuffer | Uint8Array = new TextEncoder().encode(`AWS4${config.secretAccessKey}`);
  for (const part of [dateStamp, config.region, "ses", "aws4_request"]) {
    key = await hmac(key, part);
  }
  const signature = toHex(await hmac(key, stringToSign));

  return {
    url: `https://${host}${path}`,
    headers: {
      "content-type": "application/json",
      "x-amz-date": amzDate,
      authorization:
        `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, ` +
        `SignedHeaders=content-type;host;x-amz-date, Signature=${signature}`,
    },
  };
}

export async function sendViaSes(
  input: SendEmailInput,
  env: SesEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<SesResult> {
  const config = sesConfig(env);
  if (!config) return { configured: false };

  const body = JSON.stringify(buildSesPayload(input));
  const { url, headers } = await signSesRequest(config, body);

  let response: Response;
  try {
    response = await fetchFn(url, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    return {
      configured: true,
      ok: false,
      error: `SES unreachable: ${error instanceof Error ? error.message : String(error)}`,
    };
  }

  let payload: { MessageId?: string; message?: string; Message?: string } = {};
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    return { configured: true, ok: false, error: `SES returned non-JSON [${response.status}]` };
  }

  if (!response.ok) {
    const detail = payload.message ?? payload.Message ?? `HTTP ${response.status}`;
    return { configured: true, ok: false, error: `SES rejected the email: ${detail}` };
  }
  return { configured: true, ok: true, providerId: payload.MessageId ?? null };
}

/* ------------------------------------------------------------------ */
/* SNS event intake (bounce / complaint / delivery)                    */
/* ------------------------------------------------------------------ */

export type SnsMessage = {
  Type?: string;
  MessageId?: string;
  TopicArn?: string;
  Subject?: string;
  Message?: string;
  Timestamp?: string;
  SignatureVersion?: string;
  Signature?: string;
  SigningCertURL?: string;
  SubscribeURL?: string;
  Token?: string;
};

export type SesEvent = {
  kind: "bounce" | "complaint" | "delivery";
  status: "bounced" | "complained" | "delivered";
  providerId: string | null;
  recipients: string[];
  /** Addresses to suppress: permanent bounces and complaints only. */
  suppress: string[];
  detail: string | null;
};

const SNS_HOST = /^sns\.[a-z0-9-]+\.amazonaws\.com(\.cn)?$/;

/** Default Replay topic; self-hosters override via AWS_SNS_TOPIC_ARNS
 *  (comma-separated) or AWS_SES_SNS_TOPIC_ARN. Signature alone proves AWS
 *  sent it, not that it is OUR topic — allowlist closes cross-account SNS. */
export const DEFAULT_SNS_TOPIC_ARN = "arn:aws:sns:eu-north-1:608744603238:replay-ses-events";

export function allowedSnsTopics(env: Record<string, string | undefined> = process.env): string[] {
  const raw = env["AWS_SNS_TOPIC_ARNS"] ?? env["AWS_SES_SNS_TOPIC_ARN"];
  const list = (raw ?? DEFAULT_SNS_TOPIC_ARN)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : [DEFAULT_SNS_TOPIC_ARN];
}

export function isAllowedSnsTopic(
  topicArn: string | undefined,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(topicArn) && allowedSnsTopics(env).includes(topicArn!);
}

/** Only AWS SNS hosts may serve signing certs or subscription confirmations. */
export function isSnsUrl(value: string | undefined, requirePem = false): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      SNS_HOST.test(url.hostname) &&
      (!requirePem || url.pathname.endsWith(".pem"))
    );
  } catch {
    return false;
  }
}

/** The exact string SNS signs, per AWS docs. Field order is fixed. */
export function snsCanonicalString(message: SnsMessage): string | null {
  const fields =
    message.Type === "Notification"
      ? ["Message", "MessageId", "Subject", "Timestamp", "TopicArn", "Type"]
      : message.Type === "SubscriptionConfirmation" || message.Type === "UnsubscribeConfirmation"
        ? ["Message", "MessageId", "SubscribeURL", "Timestamp", "Token", "TopicArn", "Type"]
        : null;
  if (!fields) return null;

  let canonical = "";
  for (const field of fields) {
    const value = message[field as keyof SnsMessage];
    if (value === undefined) {
      if (field === "Subject") continue; // Subject is signed only when present.
      return null;
    }
    canonical += `${field}\n${value}\n`;
  }
  return canonical;
}

const certCache = new Map<string, string>();

/**
 * Verifies an SNS signature against the AWS signing certificate.
 * `certPem` is injectable for tests; in production it is fetched from the
 * (host-validated) SigningCertURL and cached.
 */
export async function verifySnsSignature(
  message: SnsMessage,
  fetchFn: typeof fetch = fetch,
  certPem?: string,
): Promise<boolean> {
  const canonical = snsCanonicalString(message);
  if (!canonical || !message.Signature) return false;
  if (!certPem && !isSnsUrl(message.SigningCertURL, true)) return false;

  let pem = certPem;
  if (!pem) {
    pem = certCache.get(message.SigningCertURL!);
    if (!pem) {
      try {
        const response = await fetchFn(message.SigningCertURL!, {
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) return false;
        pem = await response.text();
      } catch {
        return false;
      }
      certCache.set(message.SigningCertURL!, pem);
    }
  }

  try {
    const { createVerify, X509Certificate } = await import("node:crypto");
    const key = pem.includes("BEGIN CERTIFICATE") ? new X509Certificate(pem).publicKey : pem;
    const algorithm = message.SignatureVersion === "2" ? "RSA-SHA256" : "RSA-SHA1";
    const verifier = createVerify(algorithm);
    verifier.update(canonical, "utf8");
    return verifier.verify(key, message.Signature, "base64");
  } catch {
    return false;
  }
}

type SesNotification = {
  notificationType?: string;
  eventType?: string;
  mail?: { messageId?: string };
  bounce?: {
    bounceType?: string;
    bounceSubType?: string;
    bouncedRecipients?: { emailAddress?: string; diagnosticCode?: string }[];
  };
  complaint?: {
    complaintFeedbackType?: string;
    complainedRecipients?: { emailAddress?: string }[];
  };
  delivery?: { recipients?: string[] };
};

/** Parses the SES notification inside an SNS Notification message. Null = not an SES event we track. */
export function parseSesEvent(message: SnsMessage): SesEvent | null {
  if (message.Type !== "Notification" || !message.Message) return null;
  let payload: SesNotification;
  try {
    payload = JSON.parse(message.Message) as SesNotification;
  } catch {
    return null;
  }

  const type = (payload.notificationType ?? payload.eventType ?? "").toLowerCase();
  const providerId = payload.mail?.messageId ?? null;

  if (type === "bounce" && payload.bounce) {
    const recipients = (payload.bounce.bouncedRecipients ?? [])
      .map((r) => r.emailAddress?.toLowerCase())
      .filter((r): r is string => Boolean(r));
    const permanent = payload.bounce.bounceType === "Permanent";
    return {
      kind: "bounce",
      status: "bounced",
      providerId,
      recipients,
      suppress: permanent ? recipients : [],
      detail:
        payload.bounce.bouncedRecipients?.[0]?.diagnosticCode ??
        `${payload.bounce.bounceType ?? "Bounce"} (${payload.bounce.bounceSubType ?? "unknown"})`,
    };
  }

  if (type === "complaint" && payload.complaint) {
    const recipients = (payload.complaint.complainedRecipients ?? [])
      .map((r) => r.emailAddress?.toLowerCase())
      .filter((r): r is string => Boolean(r));
    return {
      kind: "complaint",
      status: "complained",
      providerId,
      recipients,
      suppress: recipients,
      detail: payload.complaint.complaintFeedbackType ?? "complaint",
    };
  }

  if (type === "delivery" && payload.delivery) {
    return {
      kind: "delivery",
      status: "delivered",
      providerId,
      recipients: (payload.delivery.recipients ?? []).map((r) => r.toLowerCase()),
      suppress: [],
      detail: null,
    };
  }

  return null;
}
