// TanStack Start answers 406 Not Acceptable (HTML) to a request whose
// Accept header names neither text/html nor */* — exactly what OAuth
// token clients send (Accept: application/json). API routes must never
// return HTML, so widen Accept for /api/* before routing runs. The
// handler still returns JSON; this only stops the framework 406.
const ACCEPTS_HTML = /(^|,)\s*(\*\/\*|text\/html)/;

export function needsAcceptFallback(pathname: string, accept: string | null): boolean {
  if (!pathname.startsWith("/api/")) return false;
  if (!accept) return false;
  return !ACCEPTS_HTML.test(accept);
}

export function withAcceptFallback(headers: Headers, pathname: string): Headers {
  const accept = headers.get("accept");
  if (needsAcceptFallback(pathname, accept)) {
    headers.set("accept", `${accept}, */*;q=0`);
  }
  return headers;
}

export function isApiPath(pathname: string): boolean {
  return pathname.startsWith("/api/");
}
