import { describe, it, expect } from "@jest/globals";
import { formatRemaining, remainingSeconds } from "@/ui/HoldCountdown";

/**
 * The countdown is anchored to the SERVER's expiry timestamp, so the maths is
 * what protects the guest — not the rendering.
 */
describe("HoldCountdown maths", () => {
  const NOW = new Date("2026-09-15T10:00:00Z").getTime();

  it("counts the seconds left against the server clock", () => {
    const expires = new Date(NOW + 15 * 60 * 1000).toISOString();
    expect(remainingSeconds(expires, NOW)).toBe(900);
  });

  it("never goes negative", () => {
    const expires = new Date(NOW - 60_000).toISOString();
    expect(remainingSeconds(expires, NOW)).toBe(0);
  });

  it("treats an unparseable timestamp as expired, not as infinite", () => {
    expect(remainingSeconds("not-a-date", NOW)).toBe(0);
  });

  it("formats minutes and seconds with a zero-padded second", () => {
    expect(formatRemaining(900)).toBe("15:00");
    expect(formatRemaining(61)).toBe("1:01");
    expect(formatRemaining(9)).toBe("0:09");
    expect(formatRemaining(0)).toBe("0:00");
  });

  it("ignores the device clock — only the server timestamp matters", () => {
    // The same expiry evaluated at two different "now" values always counts
    // down; it never jumps back up.
    const expires = new Date(NOW + 60_000).toISOString();
    const first = remainingSeconds(expires, NOW);
    const later = remainingSeconds(expires, NOW + 30_000);
    expect(later).toBeLessThan(first);
  });
});
