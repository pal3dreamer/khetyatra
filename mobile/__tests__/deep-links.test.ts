import { parseDeepLink, routeForTarget, resolveDeepLink, toPath } from "../core/deep-links";

describe("deep links (D6/D8)", () => {
  it("strips the custom scheme", () => {
    expect(toPath("khetyatra://alerts/warnings/12")).toBe("alerts/warnings/12");
  });

  it("strips the universal-link host", () => {
    expect(toPath("https://khetyatra.app/alerts/warnings/12")).toBe("alerts/warnings/12");
    expect(toPath("https://www.khetyatra.app/farm/himalayan-orchard")).toBe("farm/himalayan-orchard");
  });

  it("parses a warning link by numeric id", () => {
    expect(parseDeepLink("khetyatra://alerts/warnings/42")).toEqual({
      type: "warning",
      idOrCode: "42",
    });
  });

  it("parses a warning link by human code", () => {
    expect(parseDeepLink("khetyatra://alerts/warnings/WRN-AUTO-1234")).toEqual({
      type: "warning",
      idOrCode: "WRN-AUTO-1234",
    });
  });

  it("parses a booking link", () => {
    expect(parseDeepLink("khetyatra://booking/AGS-12345")).toEqual({
      type: "booking",
      idOrCode: "AGS-12345",
    });
  });

  it("parses the auth verify deep link from the email", () => {
    expect(parseDeepLink("khetyatra://auth/verify?token=abc123")).toEqual({
      type: "auth-verify",
      token: "abc123",
    });
  });

  it("parses the auth reset deep link", () => {
    expect(parseDeepLink("khetyatra://auth/reset/xyz789")).toEqual({
      type: "auth-reset",
      token: "xyz789",
    });
  });

  it("parses a farm link", () => {
    expect(parseDeepLink("khetyatra://farm/himalayan-organic-orchard")).toEqual({
      type: "farm",
      slug: "himalayan-organic-orchard",
    });
  });

  it("returns unknown for a path it does not own", () => {
    expect(parseDeepLink("khetyatra://something/else")).toEqual({ type: "unknown", path: "something/else" });
    expect(resolveDeepLink("khetyatra://something/else")).toBeNull();
  });

  it("maps targets to in-app routes", () => {
    expect(routeForTarget({ type: "warning", idOrCode: "42" })).toBe("/alerts/warning/42");
    expect(routeForTarget({ type: "booking", idOrCode: "AGS-1" })).toBe("/trips/AGS-1");
    expect(routeForTarget({ type: "farm", slug: "x" })).toBe("/farm/x");
    expect(routeForTarget({ type: "auth-verify", token: "t" })).toBe("/auth/verify?token=t");
  });

  it("encodes a code that needs escaping", () => {
    expect(routeForTarget({ type: "warning", idOrCode: "W 1" })).toBe("/alerts/warning/W%201");
  });
});
