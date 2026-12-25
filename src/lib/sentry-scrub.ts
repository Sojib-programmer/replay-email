// PII scrub for Sentry: email product — never send bodies, recipients, secrets.
// Everything that leaves for Sentry passes through here first. Allowlist in
// sentry.ts decides *which* fields exist; this decides what survives in them.
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// Known secret shapes across our stack + generic bearer/JWT/assignment forms.
const SECRET =
  /\b(sk-[A-Za-z0-9_-]+|replay_[A-Za-z0-9_-]+|sb_secret_\S+|whsec_[A-Za-z0-9_-]+|rk_(?:live|test)_[A-Za-z0-9_-]+|xox[baprs]-[A-Za-z0-9-]+|gh[pousr]_[A-Za-z0-9]+|AKIA[0-9A-Z]{16})\b/g;
const BEARER = /\bBearer\s+\S+/gi;
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
// password=… / "api_key": "…" / token: … — value redacted, key kept for debuggability.
const ASSIGNMENT =
  /\b(password|passwd|secret|token|api[_-]?key|authorization|cookie|otp|pin)\b(\s*[:=]\s*"?)([^\s"',;}&]+)/gi;
// URL query strings carry tokens/reset links: keep origin+path, drop ?… and #…
const URL_WITH_QUERY = /(https?:\/\/[^\s"'<>?#]+)[?#][^\s"'<>]*/g;

export function scrubForSentry(text: string, maxLength = 2000): string {
  return text
    .replace(URL_WITH_QUERY, "$1?[redacted]")
    .replace(EMAIL, "[email]")
    .replace(BEARER, "Bearer [secret]")
    .replace(JWT, "[secret]")
    .replace(SECRET, "[secret]")
    .replace(ASSIGNMENT, "$1$2[secret]")
    .slice(0, maxLength);
}

/** Path-only route tag: no query, no hash, no email-shaped segments. */
export function scrubRoute(route: string | undefined): string | undefined {
  if (!route) return undefined;
  const path = route.split(/[?#]/, 1)[0] ?? "";
  if (!path.startsWith("/")) return undefined;
  return scrubForSentry(path, 200);
}

export type ParsedDsn = {
  /** Public key only — a legacy DSN password/secret is never retained or sent. */
  publicKey: string;
  host: string;
  projectId: string;
  envelopeUrl: string;
};

/**
 * Parse + validate a Sentry DSN. Returns null for anything malformed so a
 * bad env value degrades to no-op instead of erroring the app. DSNs are
 * public identifiers (they ship in browser bundles), not secrets — but a
 * legacy DSN's password half is a secret and is dropped here.
 */
export function parseSentryDsn(dsn: string | undefined): ParsedDsn | null {
  if (!dsn) return null;
  let url: URL;
  try {
    url = new URL(dsn.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const publicKey = decodeURIComponent(url.username);
  if (!/^[A-Za-z0-9_-]{8,}$/.test(publicKey)) return null;
  // Project id is the last path segment; ingest hosts may carry a path prefix.
  const segments = url.pathname.split("/").filter(Boolean);
  const projectId = segments[segments.length - 1] ?? "";
  if (!/^\d+$/.test(projectId)) return null;
  const prefix = segments.slice(0, -1).join("/");
  const envelopeUrl =
    `https://${url.host}${prefix ? `/${prefix}` : ""}/api/${projectId}/envelope/` +
    `?sentry_key=${encodeURIComponent(publicKey)}&sentry_version=7&sentry_client=replay-light%2F1.0`;
  return { publicKey, host: url.host, projectId, envelopeUrl };
}

export function sentryEnabled(dsn?: string): boolean {
  return parseSentryDsn(dsn) !== null;
}
