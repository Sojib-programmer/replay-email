/** Universal remote-MCP OAuth 2.1 compatibility layer (pure rules).
 *
 * One backend, one tenant model, one permission system for ChatGPT,
 * Claude, Gemini, Grok and any MCP client. Replay issues its own opaque,
 * scoped, revocable tokens — never a broad Supabase session token — so a
 * connected AI app can only do what the user approved on the consent page.
 */

export const MCP_RESOURCE = "https://replay.email/api/public/mcp";
export const MCP_ISSUER = "https://replay.email";
export const MCP_PRM_URL =
  "https://replay.email/.well-known/oauth-protected-resource/api/public/mcp";

export const MCP_SCOPES = [
  "email:send",
  "email:read",
  "domains:read",
  "suppressions:read",
] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

/** Accepted on authorize/token, preserved, but grants no tool by itself. */
export const MCP_COMPAT_SCOPES = ["offline_access", "ACCESS_VIEW_MANAGE_MCP_CONTENT"] as const;

export const MCP_SCOPE_LABELS: Record<McpScope, string> = {
  "email:send": "Send email from your verified domains",
  "email:read": "Read your email log and delivery status",
  "domains:read": "See your sending domains and verification status",
  "suppressions:read": "See suppressed (bounced/complained) addresses",
};

export const MCP_TOOL_SCOPES: Record<string, McpScope> = {
  send_email: "email:send",
  list_emails: "email:read",
  get_email: "email:read",
  list_domains: "domains:read",
  list_suppressions: "suppressions:read",
};

export function protectedResourceMetadata() {
  return {
    resource: MCP_RESOURCE,
    authorization_servers: [MCP_ISSUER],
    scopes_supported: [...MCP_SCOPES],
    bearer_methods_supported: ["header"],
    resource_name: "Replay",
    resource_documentation: "https://replay.email/developers",
  };
}

export function authorizationServerMetadata() {
  return {
    issuer: MCP_ISSUER,
    authorization_endpoint: "https://replay.email/oauth/authorize",
    token_endpoint: "https://replay.email/api/public/oauth/token",
    registration_endpoint: "https://replay.email/api/public/oauth/register",
    revocation_endpoint: "https://replay.email/api/public/oauth/revoke",
    scopes_supported: [...MCP_SCOPES, ...MCP_COMPAT_SCOPES],
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    service_documentation: "https://replay.email/developers",
    ui_locales_supported: ["en"],
  };
}

/** Parse a scope string; unknown scopes are rejected, never silently granted. */
export function parseScopes(
  raw: string | null | undefined,
): { ok: true; scopes: string[] } | { ok: false; unknown: string[] } {
  const requested = [...new Set((raw ?? "").split(/\s+/).filter(Boolean))];
  if (!requested.length) return { ok: true, scopes: [...MCP_SCOPES] };
  const allowed = new Set<string>([...MCP_SCOPES, ...MCP_COMPAT_SCOPES]);
  const unknown = requested.filter((s) => !allowed.has(s));
  if (unknown.length) return { ok: false, unknown };
  return { ok: true, scopes: requested };
}

export function toolScopes(scopes: readonly string[]): McpScope[] {
  return MCP_SCOPES.filter((s) => scopes.includes(s));
}

/** Redirect URIs: HTTPS anywhere, HTTP only on loopback; no fragment/userinfo. */
export function isValidRedirectUri(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.hash || url.username || url.password) return false;
    if (url.protocol === "https:") return true;
    if (url.protocol !== "http:") return false;
    return ["localhost", "127.0.0.1", "[::1]", "::1"].includes(url.hostname);
  } catch {
    return false;
  }
}

export function randomToken(prefix: string): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const body = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}${body}`;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** PKCE S256 verification (RFC 7636). Plain method is never accepted. */
export async function verifyPkceS256(verifier: string, challenge: string): Promise<boolean> {
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest)) === challenge;
}

export function wwwAuthenticate(scope?: string): string {
  const parts = [`Bearer resource_metadata="${MCP_PRM_URL}"`];
  if (scope) parts.push(`scope="${scope}"`);
  return parts.join(", ");
}
