import { describe, expect, it } from "vitest";

import { authRedirectErrorMessage } from "@/lib/auth-error";

describe("auth redirect error copy", () => {
  it("names the consent server error honestly (1 Jan 2027 screenshot)", () => {
    const msg = authRedirectErrorMessage("server_error", "failed to check consent required");
    expect(msg).toContain("consent error");
    expect(msg).toContain("email sign-in");
    expect(msg).not.toContain("not be enabled");
  });

  it("maps server_error, disabled provider, cancelled, and no error", () => {
    expect(authRedirectErrorMessage("server_error", null)).toContain("server error");
    expect(authRedirectErrorMessage("invalid_request", "Unsupported provider")).toContain(
      "not enabled yet",
    );
    expect(authRedirectErrorMessage("access_denied", null)).toContain("cancelled");
    expect(authRedirectErrorMessage(null, null)).toBeNull();
  });
});
