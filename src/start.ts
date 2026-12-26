import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { isApiPath, withAcceptFallback } from "./lib/api-accept";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

// OAuth/MCP clients send Accept: application/json only. Best-effort widen
// Accept on API routes before routing; withAcceptFallback never throws
// (incoming headers are immutable on workerd — mutating them 500'd every
// JSON-only API request on 26 Dec 2026).
const apiAcceptMiddleware = createMiddleware().server(async ({ next, request }) => {
  withAcceptFallback(request.headers, new URL(request.url).pathname);
  return next();
});

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    // API routes (OAuth token, MCP, public API) must never return HTML.
    if (isApiPath(new URL(request.url).pathname)) {
      return Response.json(
        { error: "server_error", error_description: "Internal server error." },
        { status: 500, headers: { "cache-control": "no-store" } },
      );
    }
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// requestMiddleware runs on every request; functionMiddleware only on server functions, where
// client sendContext is unvalidated input. Append to these arrays, never replace them.
// Enabling Lovable Cloud adds functionMiddleware: [attachSupabaseAuth], the bearer token that
// requireSupabaseAuth server functions need. Add it by hand only if Lovable Cloud or a
// user-managed Supabase project is connected, no middleware here sets Authorization, and the
// project did not intentionally replace it.
export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  // errorMiddleware outermost: any middleware/handler throw on /api/*
  // must return JSON, never the HTML error page.
  requestMiddleware: [errorMiddleware, apiAcceptMiddleware, csrfMiddleware],
}));
