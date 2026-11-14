import { describe, it, expect, jest, beforeEach } from "@jest/globals";

/**
 * The "I'm Safe" acknowledgement contract (F4/F6) and the incoming-link
 * fallbacks (F6.3).
 *
 * Two rules are pinned here because they are invisible until a real alert
 * fires:
 *  1. the ack path param must take the server's user-wide branch (numeric
 *     params target a single `alert_deliveries` row that no endpoint exposes)
 *  2. our own unknown links land on Alerts; foreign links land nowhere
 */

jest.mock("@/core/api", () => ({
  apiGet: jest.fn(),
  apiPatch: jest.fn(),
  apiPost: jest.fn(async () => ({ success: true, data: { ok: true } })),
  apiUpload: jest.fn(),
  apiDelete: jest.fn(),
}));

import { warningService } from "@/features/alerts/service";
import { resolveDeepLink, resolveIncomingLink, isAppLink } from "@/core/deep-links";
import { apiPost } from "@/core/api";

const mockPost = apiPost as unknown as jest.MockedFunction<typeof apiPost>;

describe("I'm Safe acknowledgement", () => {
  beforeEach(() => {
    mockPost.mockClear();
  });

  it("never sends a numeric id (it would target a single delivery row)", async () => {
    await warningService.acknowledge(42);
    expect(mockPost).toHaveBeenCalledWith("/safety/alerts/warning-42/ack");
  });

  it("passes a warning code through untouched", async () => {
    await warningService.acknowledge("W-2026-0142");
    expect(mockPost).toHaveBeenCalledWith("/safety/alerts/W-2026-0142/ack");
  });

  it("encodes the path segment", async () => {
    await warningService.acknowledge("W 2026/0142");
    expect(mockPost).toHaveBeenCalledWith(
      `/safety/alerts/${encodeURIComponent("W 2026/0142")}/ack`
    );
  });

  it("acks from a push deep link (F6.4)", async () => {
    const acked = await warningService.acknowledgeFromPush(
      "khetyatra://alerts/warnings/W-2026-0142"
    );
    expect(acked).toBe(true);
    expect(mockPost).toHaveBeenCalledWith("/safety/alerts/W-2026-0142/ack");
  });

  it("acks a numeric warning id from a push deep link", async () => {
    const acked = await warningService.acknowledgeFromPush("khetyatra://alerts/warnings/42");
    expect(acked).toBe(true);
    expect(mockPost).toHaveBeenCalledWith("/safety/alerts/warning-42/ack");
  });

  it("refuses to ack from a non-warning link", async () => {
    const acked = await warningService.acknowledgeFromPush("khetyatra://booking/AGS-1");
    expect(acked).toBe(false);
    expect(mockPost).not.toHaveBeenCalled();
  });
});

describe("incoming link routing (F6.3)", () => {
  it("routes a warning link to the detail screen", () => {
    expect(resolveDeepLink("khetyatra://alerts/warnings/42")).toBe("/alerts/warning/42");
  });

  it("falls back to Alerts for our own unknown links", () => {
    expect(resolveIncomingLink("khetyatra://nothing/here")).toBe("/alerts");
    expect(resolveIncomingLink("https://khetyatra.app/nowhere")).toBe("/alerts");
  });

  it("ignores links that are not ours", () => {
    expect(resolveIncomingLink("https://example.com/alerts")).toBeNull();
    expect(resolveIncomingLink("")).toBeNull();
    expect(isAppLink("https://example.com")).toBe(false);
    expect(isAppLink("khetyatra://x")).toBe(true);
    expect(isAppLink("https://khetyatra.app/farm/a")).toBe(true);
  });
});
