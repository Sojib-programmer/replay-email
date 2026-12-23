import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  MCP_RESOURCE,
  isValidRedirectUri,
  parseScopes,
  randomToken,
  sha256Hex,
  verifyPkceS256,
} from "./mcp-oauth";

/* Opaque-token OAuth 2.1 authorization server for remote MCP.
 * Tables (docs/mcp-oauth-migration.sql): mcp_oauth_clients,
 * mcp_oauth_codes, mcp_oauth_tokens. RLS on, no policies: service-role
 * only. Only SHA-256 hashes of codes/tokens/secrets are stored. */

type Row = Record<string, unknown>;
type Query = {
  select: (c: string) => Query;
  insert: (v: Row) => Query;
  update: (v: Row) => Query;
  eq: (c: string, v: unknown) => Query;
  is: (c: string, v: null) => Query;
  gt: (c: string, v: string) => Query;
  gte: (c: string, v: string) => Query;
  maybeSingle: () => Promise<{ data: Row | null; error: { message: string } | null }>;
  single: () => Promise<{ data: Row | null; error: { message: string } | null }>;
} & Promise<{ data: Row[] | null; error: { message: string } | null; count?: number | null }>;

const db = supabaseAdmin as unknown as { from: (t: string) => Query };

export type OAuthError = { error: string; error_description: string; status: number };
const err = (error: string, error_description: string, status = 400): OAuthError => ({
  error,
  error_description,
  status,
});

export type McpOAuthClient = {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
  token_endpoint_auth_method: string;
  client_secret_hash: string | null;
};

async function getClient(clientId: string): Promise<McpOAuthClient | null> {
  if (!clientId || clientId.length > 200) return null;
  const { data } = await db
    .from("mcp_oauth_clients")
    .select("client_id, client_name, redirect_uris, token_endpoint_auth_method, client_secret_hash")
    .eq("client_id", clientId)
    .maybeSingle();
  return (data as McpOAuthClient | null) ?? null;
}

export async function publicClientInfo(clientId: string) {
  const client = await getClient(clientId);
  return client ? { client_id: client.client_id, client_name: client.client_name } : null;
}

/** Dynamic Client Registration (RFC 7591), public clients by default. */
export async function registerClient(
  body: Record<string, unknown>,
  ipHash: string,
): Promise<{ ok: true; body: Row } | { ok: false; error: OAuthError }> {
  const redirectUris = body["redirect_uris"];
  if (
    !Array.isArray(redirectUris) ||
    redirectUris.length < 1 ||
    redirectUris.length > 10 ||
    !redirectUris.every((u) => typeof u === "string" && isValidRedirectUri(u))
  ) {
    return {
      ok: false,
      error: err(
        "invalid_redirect_uri",
        "redirect_uris must be 1-10 HTTPS URLs (HTTP only on loopback), without fragments.",
      ),
    };
  }
  const grantTypes = Array.isArray(body["grant_types"])
    ? (body["grant_types"] as unknown[]).filter((g): g is string => typeof g === "string")
    : ["authorization_code", "refresh_token"];
  if (!grantTypes.includes("authorization_code")) {
    return { ok: false, error: err("invalid_client_metadata", "authorization_code grant is required.") };
  }
  const authMethod =
    typeof body["token_endpoint_auth_method"] === "string"
      ? body["token_endpoint_auth_method"]
      : "none";
  if (!["none", "client_secret_post", "client_secret_basic"].includes(authMethod)) {
    return { ok: false, error: err("invalid_client_metadata", "Unsupported token_endpoint_auth_method.") };
  }
  // Abuse guard: cap registrations per source IP per hour.
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { data: recent } = await db
    .from("mcp_oauth_clients")
    .select("client_id")
    .eq("registration_ip_hash", ipHash)
    .gte("created_at", since);
  if ((recent?.length ?? 0) >= 20) {
    return { ok: false, error: err("temporarily_unavailable", "Too many client registrations. Try later.", 429) };
  }

  const clientId = randomToken("rp_client_");
  const secret = authMethod === "none" ? null : randomToken("rp_secret_");
  const name =
    typeof body["client_name"] === "string" && body["client_name"].trim()
      ? body["client_name"].trim().slice(0, 100)
      : "MCP client";
  const { error } = await db.from("mcp_oauth_clients").insert({
    client_id: clientId,
    client_name: name,
    redirect_uris: redirectUris,
    grant_types: grantTypes,
    token_endpoint_auth_method: authMethod,
    client_secret_hash: secret ? await sha256Hex(secret) : null,
    registration_ip_hash: ipHash,
  });
  if (error) return { ok: false, error: err("server_error", "Could not register client.", 500) };
  return {
    ok: true,
    body: {
      client_id: clientId,
      ...(secret ? { client_secret: secret } : {}),
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: name,
      redirect_uris: redirectUris,
      grant_types: grantTypes,
      response_types: ["code"],
      token_endpoint_auth_method: authMethod,
    },
  };
}

export type AuthorizeParams = {
  clientId: string;
  redirectUri: string;
  scopes: string[];
  state: string | null;
  codeChallenge: string;
  resource: string;
};

/** Validate an authorize request before showing consent. Never redirects
 *  errors to an unregistered URI. */
export async function validateAuthorize(
  params: URLSearchParams,
): Promise<
  | { ok: true; client: McpOAuthClient; value: AuthorizeParams }
  | { ok: false; error: OAuthError; redirect?: string }
> {
  const clientId = params.get("client_id") ?? "";
  const client = await getClient(clientId);
  if (!client) return { ok: false, error: err("invalid_client", "Unknown client_id.") };
  const redirectUri = params.get("redirect_uri") ?? "";
  if (!client.redirect_uris.includes(redirectUri)) {
    return { ok: false, error: err("invalid_request", "redirect_uri is not registered for this client.") };
  }
  const state = params.get("state");
  const fail = (error: OAuthError) => {
    const url = new URL(redirectUri);
    url.searchParams.set("error", error.error);
    url.searchParams.set("error_description", error.error_description);
    if (state) url.searchParams.set("state", state);
    return { ok: false as const, error, redirect: url.toString() };
  };
  if (params.get("response_type") !== "code") {
    return fail(err("unsupported_response_type", "Only response_type=code is supported."));
  }
  const challenge = params.get("code_challenge") ?? "";
  if (!challenge || params.get("code_challenge_method") !== "S256") {
    return fail(err("invalid_request", "PKCE with code_challenge_method=S256 is required."));
  }
  const resource = params.get("resource") ?? MCP_RESOURCE;
  if (resource !== MCP_RESOURCE) {
    return fail(err("invalid_target", `resource must be ${MCP_RESOURCE}.`));
  }
  const scopes = parseScopes(params.get("scope"));
  if (!scopes.ok) {
    return fail(err("invalid_scope", `Unknown scope: ${scopes.unknown.join(" ")}`));
  }
  return {
    ok: true,
    client,
    value: { clientId, redirectUri, scopes: scopes.scopes, state, codeChallenge: challenge, resource },
  };
}

/** Mint a single-use authorization code after user consent. */
export async function createAuthorizationCode(
  userId: string,
  value: AuthorizeParams,
  selectedScopes: string[],
): Promise<string> {
  const scopes = selectedScopes.filter((s) => value.scopes.includes(s));
  const code = randomToken("rpo_code_");
  const { error } = await db.from("mcp_oauth_codes").insert({
    code_hash: await sha256Hex(code),
    client_id: value.clientId,
    user_id: userId,
    redirect_uri: value.redirectUri,
    scopes,
    resource: value.resource,
    code_challenge: value.codeChallenge,
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  });
  if (error) throw new Error("Could not create authorization code.");
  const url = new URL(value.redirectUri);
  url.searchParams.set("code", code);
  if (value.state) url.searchParams.set("state", value.state);
  return url.toString();
}

async function issueTokens(
  userId: string,
  clientId: string,
  scopes: string[],
  familyId: string,
): Promise<Row> {
  const access = randomToken("rpo_at_");
  const refresh = randomToken("rpo_rt_");
  const now = Date.now();
  const rows = [
    {
      token_hash: await sha256Hex(access),
      kind: "access",
      client_id: clientId,
      user_id: userId,
      scopes,
      resource: MCP_RESOURCE,
      family_id: familyId,
      expires_at: new Date(now + 3_600_000).toISOString(),
    },
    {
      token_hash: await sha256Hex(refresh),
      kind: "refresh",
      client_id: clientId,
      user_id: userId,
      scopes,
      resource: MCP_RESOURCE,
      family_id: familyId,
      expires_at: new Date(now + 30 * 24 * 3_600_000).toISOString(),
    },
  ];
  for (const row of rows) {
    const { error } = await db.from("mcp_oauth_tokens").insert(row);
    if (error) throw new Error("Could not issue tokens.");
  }
  return {
    access_token: access,
    token_type: "Bearer",
    expires_in: 3600,
    refresh_token: refresh,
    scope: scopes.join(" "),
  };
}

async function authenticateClient(
  params: Record<string, string>,
  authorization: string | null,
): Promise<McpOAuthClient | null> {
  let clientId = params["client_id"] ?? "";
  let secret = params["client_secret"] ?? "";
  if (authorization?.startsWith("Basic ")) {
    try {
      const decoded = atob(authorization.slice(6));
      const split = decoded.indexOf(":");
      clientId = decodeURIComponent(decoded.slice(0, split));
      secret = decodeURIComponent(decoded.slice(split + 1));
    } catch {
      return null;
    }
  }
  const client = await getClient(clientId);
  if (!client) return null;
  if (client.token_endpoint_auth_method === "none") return client;
  if (!secret || !client.client_secret_hash) return null;
  return (await sha256Hex(secret)) === client.client_secret_hash ? client : null;
}

export async function exchangeToken(
  params: Record<string, string>,
  authorization: string | null,
): Promise<{ ok: true; body: Row } | { ok: false; error: OAuthError }> {
  const client = await authenticateClient(params, authorization);
  if (!client) return { ok: false, error: err("invalid_client", "Client authentication failed.", 401) };
  const grant = params["grant_type"];

  if (grant === "authorization_code") {
    const code = params["code"] ?? "";
    const { data: row } = await db
      .from("mcp_oauth_codes")
      .select("*")
      .eq("code_hash", await sha256Hex(code))
      .maybeSingle();
    if (!row || row["client_id"] !== client.client_id) {
      return { ok: false, error: err("invalid_grant", "Authorization code is invalid.") };
    }
    // Single use: claim atomically before any other check that could race.
    const { data: claimed } = await db
      .from("mcp_oauth_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("code_hash", row["code_hash"])
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("code_hash");
    if (!claimed?.length) {
      return { ok: false, error: err("invalid_grant", "Authorization code expired or already used.") };
    }
    if (params["redirect_uri"] !== row["redirect_uri"]) {
      return { ok: false, error: err("invalid_grant", "redirect_uri does not match the authorization request.") };
    }
    const verifier = params["code_verifier"] ?? "";
    if (!(await verifyPkceS256(verifier, String(row["code_challenge"])))) {
      return { ok: false, error: err("invalid_grant", "PKCE verification failed.") };
    }
    if (params["resource"] && params["resource"] !== MCP_RESOURCE) {
      return { ok: false, error: err("invalid_target", `resource must be ${MCP_RESOURCE}.`) };
    }
    const family = crypto.randomUUID();
    return {
      ok: true,
      body: await issueTokens(
        String(row["user_id"]),
        client.client_id,
        (row["scopes"] as string[]) ?? [],
        family,
      ),
    };
  }

  if (grant === "refresh_token") {
    const token = params["refresh_token"] ?? "";
    const { data: row } = await db
      .from("mcp_oauth_tokens")
      .select("*")
      .eq("token_hash", await sha256Hex(token))
      .eq("kind", "refresh")
      .maybeSingle();
    if (!row || row["client_id"] !== client.client_id) {
      return { ok: false, error: err("invalid_grant", "Refresh token is invalid.") };
    }
    if (row["revoked_at"]) {
      // Reuse of a rotated refresh token: kill the whole family.
      await db
        .from("mcp_oauth_tokens")
        .update({ revoked_at: new Date().toISOString() })
        .eq("family_id", row["family_id"]);
      return { ok: false, error: err("invalid_grant", "Refresh token was already used; session revoked.") };
    }
    if (new Date(String(row["expires_at"])).getTime() <= Date.now()) {
      return { ok: false, error: err("invalid_grant", "Refresh token expired.") };
    }
    const { data: claimed } = await db
      .from("mcp_oauth_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("token_hash", row["token_hash"])
      .is("revoked_at", null)
      .select("token_hash");
    if (!claimed?.length) {
      return { ok: false, error: err("invalid_grant", "Refresh token was already used.") };
    }
    // Optional scope narrowing on refresh, never widening.
    let scopes = (row["scopes"] as string[]) ?? [];
    if (params["scope"]) {
      const parsed = parseScopes(params["scope"]);
      if (!parsed.ok || parsed.scopes.some((s) => !scopes.includes(s))) {
        return { ok: false, error: err("invalid_scope", "Requested scope exceeds the original grant.") };
      }
      scopes = parsed.scopes;
    }
    // Rotation retires the family's earlier access tokens too, so only the
    // newly issued pair stays valid.
    await db
      .from("mcp_oauth_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("family_id", row["family_id"])
      .is("revoked_at", null);
    return {
      ok: true,
      body: await issueTokens(String(row["user_id"]), client.client_id, scopes, String(row["family_id"])),
    };
  }

  return { ok: false, error: err("unsupported_grant_type", "Use authorization_code or refresh_token.") };
}

export async function revokeToken(
  params: Record<string, string>,
  authorization: string | null,
): Promise<void> {
  const client = await authenticateClient(params, authorization);
  const token = params["token"] ?? "";
  if (!client || !token) return; // RFC 7009: always 200, leak nothing.
  const { data: row } = await db
    .from("mcp_oauth_tokens")
    .select("client_id, family_id, kind")
    .eq("token_hash", await sha256Hex(token))
    .maybeSingle();
  if (!row || row["client_id"] !== client.client_id) return;
  // Revoking either token ends the whole connection: an access-token
  // revocation that left the refresh token alive could be undone by
  // refreshing (23 Dec 2026 scan).
  await db
    .from("mcp_oauth_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("family_id", row["family_id"])
    .is("revoked_at", null);
}

export type McpOAuthCaller = { userId: string; keyId: null; scopes: string[]; clientId: string };

export async function authenticateMcpOAuth(request: Request): Promise<McpOAuthCaller | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token.startsWith("rpo_at_")) return null;
  const { data: row } = await db
    .from("mcp_oauth_tokens")
    .select("user_id, client_id, scopes, resource, expires_at, revoked_at")
    .eq("token_hash", await sha256Hex(token))
    .eq("kind", "access")
    .maybeSingle();
  if (!row || row["revoked_at"] || row["resource"] !== MCP_RESOURCE) return null;
  if (new Date(String(row["expires_at"])).getTime() <= Date.now()) return null;
  await db
    .from("mcp_oauth_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("token_hash", await sha256Hex(token));
  return {
    userId: String(row["user_id"]),
    keyId: null,
    scopes: (row["scopes"] as string[]) ?? [],
    clientId: String(row["client_id"]),
  };
}
