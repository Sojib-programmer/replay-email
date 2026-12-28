import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const auth = readFileSync("src/routes/auth.tsx", "utf8");

describe("GitHub sign-up/sign-in", () => {
  it("shows a Continue with GitHub button beside Google and Microsoft", () => {
    expect(auth).toContain("Continue with GitHub");
    expect(auth).toContain("Continue with Google");
    expect(auth).toContain("Continue with Microsoft");
    expect(auth).toContain('signIn("github")');
  });

  it("routes GitHub through Supabase Auth, not the Lovable wrapper", () => {
    // @lovable.dev/cloud-auth-js only supports google/apple/microsoft/lovable.
    expect(auth).toContain('supabase.auth.signInWithOAuth({');
    expect(auth).toContain('provider: "github"');
    expect(auth).toContain("read:user user:email");
    expect(auth).not.toContain('lovable.auth.signInWithOAuth("github"');
  });

  it("returns to /auth and fails honestly while the provider is disabled", () => {
    expect(auth).toContain("redirectTo: `${window.location.origin}/auth`");
    expect(auth).toContain("GitHub sign-in is not enabled yet");
  });
});
