import { describe, expect, it } from "vitest";

import { newPasswordError } from "@/lib/password";

describe("new password rule", () => {
  it("needs at least 8 characters", () => {
    expect(newPasswordError("1234567", "1234567")).toMatch(/at least 8/);
    expect(newPasswordError("12345678", "12345678")).toBeNull();
  });
  it("needs both entries to match", () => {
    expect(newPasswordError("12345678", "12345679")).toMatch(/match/);
  });
});
