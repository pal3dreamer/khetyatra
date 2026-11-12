import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { TestServer } from "./helpers/server.js";

// Must be set before the server module loads: server.ts only auto-listen when
// NODE_ENV !== "test", and we bind our own ephemeral port below.
process.env.NODE_ENV = "test";

const { default: app } = await import("../server.js");
const { startServer, call, TOKENS } = await import("./helpers/server.js");
const { buildPushMessages, sendPush } = await import("../services/pushService.js");

let server: TestServer;

describe("CS-C — Devices & push transport (docs/mobile/01 §4)", () => {
  before(async () => {
    server = await startServer(app);
  });

  after(() => {
    server?.close();
  });

  describe("POST /devices", () => {
    it("rejects anonymous callers with 401", async () => {
      const { status } = await call(server.base, "POST", "/api/devices", "anon", {
        push_token: "ExponentPushToken[test]",
        platform: "android",
      });
      assert.equal(status, 401);
    });

    it("validates push_token presence", async () => {
      const { status, json } = await call(server.base, "POST", "/api/devices", "guest", {
        platform: "android",
      });
      assert.equal(status, 400);
      assert.equal(json.success, false);
    });

    it("validates platform enum", async () => {
      const { status } = await call(server.base, "POST", "/api/devices", "guest", {
        push_token: "ExponentPushToken[test]",
        platform: "windows-phone",
      });
      assert.equal(status, 400);
    });

    it("registers a device for an authenticated user", async () => {
      const { status, json } = await call(server.base, "POST", "/api/devices", "guest", {
        push_token: "ExponentPushToken[test-guest]",
        platform: "android",
        app_version: "1.0.0",
      });
      assert.equal(status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data?.ok, true);
    });
  });

  describe("DELETE /devices/:push_token", () => {
    it("rejects anonymous callers with 401", async () => {
      const { status } = await call(
        server.base,
        "DELETE",
        "/api/devices/ExponentPushToken%5Btest%5D",
        "anon"
      );
      assert.equal(status, 401);
    });

    it("unregisters a token for the authenticated owner (idempotent)", async () => {
      const { status, json } = await call(
        server.base,
        "DELETE",
        "/api/devices/ExponentPushToken%5Btest-guest%5D",
        "guest"
      );
      assert.equal(status, 200);
      assert.equal(json.data?.ok, true);
    });
  });

  describe("GET /notifications/unread-count", () => {
    it("requires a JWT", async () => {
      const { status } = await call(server.base, "GET", "/api/notifications/unread-count", "anon");
      assert.equal(status, 401);
    });
  });

  describe("pushService", () => {
    it("skips sending entirely in mock DB mode (no network, no rows)", async () => {
      const result = await sendPush(3, { title: "t", body: "b" });
      assert.equal(result.skipped, true);
      assert.equal(result.sent, 0);
      assert.equal(result.failed, 0);
    });

    it("filters non-Expo tokens and maps the §4.2 data contract", () => {
      const messages = buildPushMessages(
        ["ExponentPushToken[ok]", "not-a-token", "ExpoPushToken[ok2]"],
        {
          title: "Orange Alert",
          body: "Heavy rainfall expected",
          data: {
            kind: "alert",
            notification_id: 123,
            severity: "Orange",
            deep_link: "khetyatra://alerts/warnings/W-2026-0142",
          },
        }
      );
      assert.equal(messages.length, 2);
      assert.deepEqual(messages.map((m) => m.to), ["ExponentPushToken[ok]", "ExpoPushToken[ok2]"]);
      const data = messages[0].data as Record<string, unknown>;
      assert.equal(data.kind, "alert");
      assert.equal(data.notification_id, 123);
      assert.equal(data.deep_link, "khetyatra://alerts/warnings/W-2026-0142");
      // Alert severity escalates priority for iOS/Android delivery.
      assert.equal(messages[0].priority, "high");
    });

    it("keeps default priority for non-urgent notifications", () => {
      const messages = buildPushMessages(["ExponentPushToken[ok]"], {
        title: "Booking confirmed",
        body: "Ref AGS-12345",
        data: { kind: "booking", severity: "info" },
      });
      assert.equal(messages[0].priority, "default");
    });
  });
});
