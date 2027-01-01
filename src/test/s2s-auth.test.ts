import { describe, expect, it } from "vitest";

import { authenticateS2s, s2sCanonical, sha256Hex } from "@/lib/s2s-auth.server";

const HOUSE = "house-user-id";
const NOW = 1_767_225_600_000;

async function makeKey() {
  const pair = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const publicKeyB64 = Buffer.from(raw).toString("base64");
  return { pair, publicKeyB64 };
}

async function signedRequest(
  pair: CryptoKeyPair,
  body: string,
  opts: { ts?: number; nonce?: string; keyId?: string; tamperBody?: string } = {},
) {
  const ts = String(opts.ts ?? NOW);
  const nonce = opts.nonce ?? "0123456789abcdef0123456789abcdef";
  const canonical = s2sCanonical(
    "POST",
    "/api/public/mcp",
    ts,
    nonce,
    await sha256Hex(opts.tamperBody ?? body),
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, new TextEncoder().encode(canonical)),
  );
  return new Request("https://replay.email/api/public/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-replay-s2s-key-id": opts.keyId ?? "muse-house-1",
      "x-replay-s2s-timestamp": ts,
      "x-replay-s2s-nonce": nonce,
      "x-replay-s2s-signature": Buffer.from(sig).toString("base64url"),
    },
    body,
  });
}

describe("S2S Ed25519 house connection", () => {
  it("accepts a correctly signed request and maps to house user + scopes", async () => {
    const { pair, publicKeyB64 } = await makeKey();
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const caller = await authenticateS2s(await signedRequest(pair, body), body, {
      publicKeyB64,
      houseUserId: HOUSE,
    }, NOW);
    expect(caller?.userId).toBe(HOUSE);
    expect(caller?.keyId).toBe("muse-house-1");
    expect(caller?.scopes).toContain("email:send");
  });

  it("rejects tampered body, expired timestamp, wrong key id, replayed nonce", async () => {
    const { pair, publicKeyB64 } = await makeKey();
    const env = { publicKeyB64, houseUserId: HOUSE };
    const body = "{}";
    expect(
      await authenticateS2s(await signedRequest(pair, body, { tamperBody: "x" }), body, env, NOW),
    ).toBeNull();
    expect(
      await authenticateS2s(
        await signedRequest(pair, body, { ts: NOW - 10 * 60_000, nonce: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" }),
        body, env, NOW,
      ),
    ).toBeNull();
    expect(
      await authenticateS2s(
        await signedRequest(pair, body, { keyId: "other", nonce: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" }),
        body, env, NOW,
      ),
    ).toBeNull();
    const req = await signedRequest(pair, body, { nonce: "cccccccccccccccccccccccccccccccc" });
    expect(await authenticateS2s(req, body, env, NOW)).not.toBeNull();
    const replay = await signedRequest(pair, body, { nonce: "cccccccccccccccccccccccccccccccc" });
    expect(await authenticateS2s(replay, body, env, NOW)).toBeNull();
  });

  it("fails closed when env is unset and when signature is from another key", async () => {
    const { pair, publicKeyB64 } = await makeKey();
    const other = await makeKey();
    const body = "{}";
    expect(
      await authenticateS2s(await signedRequest(pair, body, { nonce: "dddddddddddddddddddddddddddddddd" }), body, {}, NOW),
    ).toBeNull();
    expect(
      await authenticateS2s(
        await signedRequest(other.pair, body, { nonce: "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee" }),
        body, { publicKeyB64, houseUserId: HOUSE }, NOW,
      ),
    ).toBeNull();
  });
});
