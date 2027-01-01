/** S2S cryptographic house connection (1 Jan 2027).
 *
 * Server-to-server Ed25519 signed requests for house/internal use —
 * no Google, no OAuth consent, no shared bearer secret. Same pattern
 * as the inbound relay (inbound-auth.server.ts): the private half
 * lives only on the calling machine (600-perm key file), the server
 * holds only the public key, which is not a secret.
 *
 * Request headers:
 *   x-replay-s2s-key-id:    key identifier, e.g. "muse-house-1"
 *   x-replay-s2s-timestamp: unix milliseconds
 *   x-replay-s2s-nonce:     random hex, unique per request
 *   x-replay-s2s-signature: base64url Ed25519 signature over
 *     "v1\n{METHOD}\n{pathname}\n{timestamp}\n{nonce}\n{sha256hex(body)}"
 *
 * Server env (fail-closed when unset):
 *   REPLAY_S2S_PUBLIC_KEY   base64 raw 32-byte Ed25519 public key
 *   REPLAY_S2S_KEY_ID       expected key id (default "muse-house-1")
 *   REPLAY_S2S_HOUSE_USER_ID  account the S2S caller acts as
 *   REPLAY_S2S_SCOPES       space-separated scopes (default MCP read/send set)
 *
 * Replay window: 5 minutes on timestamp; nonce is inside the signed
 * payload. Nonce uniqueness is enforced best-effort in-memory only
 * (stateless workers) — send idempotency keys remain the hard guard
 * against duplicate sends. Fail-closed on every error. */

export const S2S_DEFAULT_KEY_ID = "muse-house-1";
export const S2S_DEFAULT_SCOPES = [
  "email:send",
  "email:read",
  "domains:read",
  "suppressions:read",
];
const WINDOW_MS = 5 * 60_000;
const seenNonces = new Map<string, number>();

export type S2sCaller = { userId: string; keyId: string; scopes: string[] };

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function s2sCanonical(
  method: string,
  pathname: string,
  timestamp: string,
  nonce: string,
  bodyHashHex: string,
): string {
  return ["v1", method.toUpperCase(), pathname, timestamp, nonce, bodyHashHex].join("\n");
}

export type S2sEnv = {
  publicKeyB64?: string | undefined;
  keyId?: string | undefined;
  houseUserId?: string | undefined;
  scopes?: string | undefined;
};

export async function authenticateS2s(
  request: Request,
  bodyText: string,
  env: S2sEnv = {
    publicKeyB64: process.env["REPLAY_S2S_PUBLIC_KEY"],
    keyId: process.env["REPLAY_S2S_KEY_ID"],
    houseUserId: process.env["REPLAY_S2S_HOUSE_USER_ID"],
    scopes: process.env["REPLAY_S2S_SCOPES"],
  },
  now: number = Date.now(),
): Promise<S2sCaller | null> {
  const keyId = request.headers.get("x-replay-s2s-key-id");
  const timestamp = request.headers.get("x-replay-s2s-timestamp");
  const nonce = request.headers.get("x-replay-s2s-nonce");
  const signature = request.headers.get("x-replay-s2s-signature");
  if (!keyId || !timestamp || !nonce || !signature) return null;
  if (!env.publicKeyB64 || !env.houseUserId) return null; // fail-closed
  if (keyId !== (env.keyId ?? S2S_DEFAULT_KEY_ID)) return null;
  if (!/^[0-9a-f]{16,64}$/i.test(nonce)) return null;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > WINDOW_MS) return null;

  const nonceKey = `${keyId}:${nonce}`;
  for (const [k, exp] of seenNonces) if (exp < now) seenNonces.delete(k);
  if (seenNonces.has(nonceKey)) return null;

  try {
    const pathname = new URL(request.url).pathname;
    const canonical = s2sCanonical(
      request.method,
      pathname,
      timestamp,
      nonce,
      await sha256Hex(bodyText),
    );
    const key = await crypto.subtle.importKey(
      "raw",
      b64ToBytes(env.publicKeyB64) as BufferSource,
      { name: "Ed25519" },
      false,
      ["verify"],
    );
    const ok = await crypto.subtle.verify(
      { name: "Ed25519" },
      key,
      b64ToBytes(signature) as BufferSource,
      new TextEncoder().encode(canonical),
    );
    if (!ok) return null;
  } catch {
    return null;
  }
  seenNonces.set(nonceKey, now + WINDOW_MS);
  const scopes = env.scopes?.trim() ? env.scopes.trim().split(/\s+/) : [...S2S_DEFAULT_SCOPES];
  return { userId: env.houseUserId, keyId, scopes };
}
