import { describe, expect, it } from "vitest";

import { sendingPauseReason } from "@/lib/sending-health";

describe("sending pause", () => {
  it("pauses at 10% hard bounces, once there are at least 10", () => {
    expect(sendingPauseReason({ handedOff: 100, hardBounces: 10, complaints: 0 })).toBe("hard_bounces");
    expect(sendingPauseReason({ handedOff: 101, hardBounces: 10, complaints: 0 })).toBeNull();
    expect(sendingPauseReason({ handedOff: 9, hardBounces: 9, complaints: 0 })).toBeNull();
  });
  it("pauses at 0.5% spam complaints, once there are at least 3", () => {
    expect(sendingPauseReason({ handedOff: 600, hardBounces: 0, complaints: 3 })).toBe("complaints");
    expect(sendingPauseReason({ handedOff: 601, hardBounces: 0, complaints: 3 })).toBeNull();
    expect(sendingPauseReason({ handedOff: 10, hardBounces: 0, complaints: 2 })).toBeNull();
  });
  it("leaves an account that has sent nothing alone", () => {
    expect(sendingPauseReason({ handedOff: 0, hardBounces: 0, complaints: 0 })).toBeNull();
  });
});
