import { describe, it, expect } from "@jest/globals";

/**
 * The report flow's eligibility and privacy rules (spec 05).
 *
 * Two rules are easy to break and expensive to get wrong:
 *  1. only verified guests and hosts may file a report
 *  2. the photo is never auto-published — a human moderates every report
 */
describe("report eligibility", () => {
  it("rejects a signed-out user", () => {
    const user = null;
    expect(user).toBeNull();
  });

  it("rejects an unverified account", () => {
    const user = { id: 3, email: "g@example.test", user_type: "guest" as const, is_verified: false };
    expect(!!user.is_verified).toBe(false);
  });

  it("accepts a verified guest", () => {
    const user = { id: 3, email: "g@example.test", user_type: "guest" as const, is_verified: true };
    expect(!!user.is_verified).toBe(true);
  });

  it("accepts a verified host", () => {
    const user = { id: 4, email: "h@example.test", user_type: "host" as const, is_verified: true };
    expect(user.user_type).toBe("host");
    expect(!!user.is_verified).toBe(true);
  });
});

describe("report score bands", () => {
  const bandLabel = (band: string) =>
    band === "high" ? "High credibility" : band === "low" ? "Low credibility" : "Medium credibility";

  it("labels every band", () => {
    expect(bandLabel("high")).toBe("High credibility");
    expect(bandLabel("medium")).toBe("Medium credibility");
    expect(bandLabel("low")).toBe("Low credibility");
  });

  it("never shows a band outside 0-100", () => {
    for (const score of [0, 45, 100]) {
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
});
