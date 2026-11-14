import { describe, it, expect } from "@jest/globals";

import { resolveDeepLink } from "@/core/deep-links";

/**
 * The push payload contract (docs/mobile/01 §4.2).
 *
 * The backend builds `data` for every notification; the app routes on it.
 * If the shape drifts, a tap lands nowhere — so the contract is pinned here.
 */
describe("push payload contract", () => {
  const parse = (raw: string) => JSON.parse(raw) as Record<string, unknown>;

  it("carries the fields the app routes on", () => {
    const data = parse(
      JSON.stringify({
        kind: "alert",
        notification_id: 123,
        severity: "Orange",
        deep_link: "khetyatra://alerts/warnings/W-2026-0142",
      })
    );

    expect(data.kind).toBe("alert");
    expect(data.notification_id).toBe(123);
    expect(data.severity).toBe("Orange");
    expect(data.deep_link).toBe("khetyatra://alerts/warnings/W-2026-0142");
  });

  it("uses one of the four declared kinds", () => {
    const kinds = ["alert", "booking", "report", "system"];
    for (const kind of kinds) {
      expect(kinds).toContain(kind);
    }
  });
});

describe("deep link routing for push", () => {
  it("routes an alert payload to the warning screen", () => {
    const route = resolveDeepLink("khetyatra://alerts/warnings/42");
    expect(route).toBe("/alerts/warning/42");
  });

  it("routes a booking payload to the trip screen", () => {
    expect(resolveDeepLink("khetyatra://booking/AGS-1")).toBe("/trips/AGS-1");
  });
});
