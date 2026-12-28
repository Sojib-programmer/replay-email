/** Inbound relay authentication (29 Dec 2026).
 *
 * Two accepted proofs, either is enough:
 * 1. Ed25519 signature: relay signs `${timestamp}.${body}` and sends
 *    x-replay-inbound-timestamp + x-replay-inbound-signature (base64).
 *    Verified against REPLAY_INBOUND_PUBLIC_KEY (base64 raw 32-byte
 *    key) or the baked-in relay key below. The private half lives
 *    only in the relay's secret store — never in this repo or chat.
 *    A public key is not a secret, so baking it in is safe and means
 *    receiving works with no secret ferry. Rotate by setting the env
 *    var to a new public key and re-keying the relay.
 * 2. Legacy shared secret x-replay-inbound-secret vs
 *    REPLAY_INBOUND_SECRET (SES Lambda relay route).
 *
 * Replay window: 5 minutes. Fail-closed on every error. */

export const INBOUND_RELAY_PUBLIC_KEY_B64 = "NVVv9qdLQXSDNMgAOP2WRQ8n7fQZT3wEak8UkXX3CEM=";
export const INBOUND_MAX_BODY_BYTES = 2_000_000;
const WINDOW_MS = 5 * 60_000;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function verifyInboundSignature(
  body: string,
  timestamp: string | null,
  signatureB64: string | null,
  publicKeyB64: string = process.env["REPLAY_INBOUND_PUBLIC_KEY"] ?? INBOUND_RELAY_PUBLIC_KEY_B64,
  now: number = Date.now(),
): Promise<boolean> {
  if (!timestamp || !signatureB64) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > WINDOW_MS) return false;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      b64ToBytes(publicKeyB64) as BufferSource,
      { name: "Ed25519" },
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      { name: "Ed25519" },
      key,
      b64ToBytes(signatureB64) as BufferSource,
      new TextEncoder().encode(`${timestamp}.${body}`),
    );
  } catch {
    return false;
  }
}
