import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// 21 Dec 2026 incident: .env was deleted for the public repo, Lovable's
// build baked no VITE_SUPABASE_* into the client bundle, and every page
// threw "Missing Supabase environment variable(s)" into the root error
// boundary ("This page didn't load") while SSR still returned 200.
describe("public env guard", () => {
  const env = readFileSync(".env", "utf8");

  it("keeps the public Supabase client config the build bakes in", () => {
    expect(env).toMatch(/^VITE_SUPABASE_URL="https:\/\//m);
    expect(env).toMatch(/^VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_/m);
  });

  it("contains no secret or service-role key", () => {
    expect(env).not.toMatch(/sb_secret_|service_role|SERVICE_ROLE/);
  });

  it("root auth listener cannot blank the site", () => {
    const root = readFileSync("src/routes/__root.tsx", "utf8");
    expect(root).toContain("[auth] listener unavailable");
  });
});
