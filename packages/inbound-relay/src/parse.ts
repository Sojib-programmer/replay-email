import PostalMime from "postal-mime";

/** Raw MIME -> the JSON shape POST /api/public/ses-inbound accepts.
 * Attachments are metadata-only for now (name/type/size); bodies are
 * never stored until attachment storage + virus scan ship. */
export type InboundPayload = {
  from: string;
  to: string[];
  cc?: string[];
  subject: string;
  text: string;
  html?: string;
  messageId?: string;
  inReplyTo?: string;
  spamVerdict?: "PASS" | "FAIL" | "GRAY" | "PROCESSING_FAILED";
  virusVerdict?: "PASS" | "FAIL" | "GRAY" | "PROCESSING_FAILED";
  authVerdicts?: { spf?: string; dkim?: string; dmarc?: string };
  attachments?: { filename: string; mimeType?: string; size?: number }[];
};

const addr = (a: { address?: string; name?: string } | undefined): string =>
  a?.address ? (a.name ? `${a.name} <${a.address}>` : a.address) : "";

export function authVerdictsFromHeaders(
  get: (name: string) => string | null,
): InboundPayload["authVerdicts"] {
  const raw = get("authentication-results") ?? "";
  if (!raw) return undefined;
  const pick = (k: string) => raw.match(new RegExp(`${k}=([a-z]+)`, "i"))?.[1]?.toLowerCase();
  const out = { spf: pick("spf"), dkim: pick("dkim"), dmarc: pick("dmarc") };
  return out.spf || out.dkim || out.dmarc ? out : undefined;
}

export async function parseRawMail(
  raw: ArrayBuffer | Uint8Array | string,
  envelopeTo: string,
  headers?: (name: string) => string | null,
): Promise<InboundPayload> {
  const mail = await PostalMime.parse(raw as ArrayBuffer);
  const to = (mail.to ?? []).map(addr).filter(Boolean);
  if (!to.some((t) => t.toLowerCase().includes(envelopeTo.toLowerCase()))) to.push(envelopeTo);
  const cc = (mail.cc ?? []).map(addr).filter(Boolean);
  const payload: InboundPayload = {
    from: addr(mail.from) || "unknown@unknown",
    to: to.slice(0, 50),
    subject: (mail.subject ?? "").slice(0, 500),
    text: (mail.text ?? "").slice(0, 500_000),
    ...(cc.length ? { cc: cc.slice(0, 50) } : {}),
    ...(mail.html ? { html: mail.html.slice(0, 1_000_000) } : {}),
    ...(mail.messageId ? { messageId: mail.messageId.slice(0, 500) } : {}),
    ...(mail.inReplyTo ? { inReplyTo: mail.inReplyTo.slice(0, 500) } : {}),
    ...(mail.attachments?.length
      ? {
          attachments: mail.attachments.slice(0, 50).map((a) => ({
            filename: a.filename ?? "attachment",
            ...(a.mimeType ? { mimeType: a.mimeType } : {}),
            ...(typeof a.content === "object" && a.content && "byteLength" in a.content
              ? { size: (a.content as ArrayBuffer).byteLength }
              : {}),
          })),
        }
      : {}),
  };
  const auth = headers ? authVerdictsFromHeaders(headers) : undefined;
  if (auth) payload.authVerdicts = auth;
  return payload;
}

function b64(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** Sign `${timestamp}.${body}` with the relay Ed25519 private key
 * (base64 raw 32-byte seed, from the relay secret store only). */
export async function signPayload(
  body: string,
  privateKeyB64: string,
  now: number = Date.now(),
): Promise<{ timestamp: string; signature: string }> {
  const seed = Uint8Array.from(atob(privateKeyB64), (c) => c.charCodeAt(0));
  // WebCrypto wants PKCS8; wrap the raw seed in the Ed25519 prefix.
  const pkcs8 = new Uint8Array([
    0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
    ...seed,
  ]);
  const key = await crypto.subtle.importKey("pkcs8", pkcs8 as BufferSource, { name: "Ed25519" }, false, [
    "sign",
  ]);
  const timestamp = String(now);
  const sig = await crypto.subtle.sign(
    { name: "Ed25519" },
    key,
    new TextEncoder().encode(`${timestamp}.${body}`),
  );
  return { timestamp, signature: b64(new Uint8Array(sig)) };
}

export async function deliverPayload(
  payload: InboundPayload,
  env: { REPLAY_INBOUND_URL?: string; REPLAY_INBOUND_PRIVATE_KEY: string },
  fetchFn: typeof fetch = fetch,
): Promise<{ status: number; body: string }> {
  const body = JSON.stringify(payload);
  const { timestamp, signature } = await signPayload(body, env.REPLAY_INBOUND_PRIVATE_KEY);
  const res = await fetchFn(env.REPLAY_INBOUND_URL ?? "https://replay.email/api/public/ses-inbound", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-replay-inbound-timestamp": timestamp,
      "x-replay-inbound-signature": signature,
    },
    body,
  });
  return { status: res.status, body: await res.text() };
}
