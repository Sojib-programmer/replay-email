// TanStack Start's SSR path answers 406 to a request whose Accept header
// names neither text/html nor */* — exactly what OAuth token clients send
// (Accept: application/json). Exact server-route handlers bypass that
// check, so widening Accept is only belt-and-braces. It must NEVER throw:
// on workerd the incoming request's headers are immutable and set() throws
// TypeError, which turned every JSON-only API request into a 500 HTML page
// before any handler ran (26 Dec 2026 regression). Best-effort only.
const ACCEPTS_HTML = /(^|,)\s*(\*\/\*|text\/html)/;

export function needsAcceptFallback(pathname: string, accept: string | null): boolean {
  if (!pathname.startsWith("/api/")) return false;
  if (!accept) return false;
  return !ACCEPTS_HTML.test(accept);
}

export function withAcceptFallback(headers: Headers, pathname: string): Headers {
  const accept = headers.get("accept");
  if (needsAcceptFallback(pathname, accept)) {
    try {
      headers.set("accept", `${accept}, */*;q=0`);
    } catch {
      // Immutable incoming headers (workerd): leave Accept as sent.
      // Server-route handlers run regardless; never 500 over Accept.
    }
  }
  return headers;
}

export function isApiPath(pathname: string): boolean {
  return pathname.startsWith("/api/");
}
