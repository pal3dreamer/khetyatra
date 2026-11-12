import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { TestServer, Actor } from "./helpers/server.js";

// Must be set before the server module loads: server.ts only auto-listens when
// NODE_ENV !== "test", and we bind our own ephemeral port below.
process.env.NODE_ENV = "test";

const { default: app } = await import("../server.js");
const { startServer, call } = await import("./helpers/server.js");

let server: TestServer;

describe("CS-G — Ops (docs/mobile/01 §8)", () => {
  before(async () => {
    server = await startServer(app);
  });

  after(() => {
    server?.close();
  });

  describe("GET /jobs/status", () => {
    it("rejects anonymous callers with 401", async () => {
      const { status } = await call(server.base, "GET", "/api/jobs/status", "anon");
      assert.equal(status, 401);
    });

    it("rejects non-admin callers with 403", async () => {
      assert.equal((await call(server.base, "GET", "/api/jobs/status", "guest")).status, 403);
      assert.equal((await call(server.base, "GET", "/api/jobs/status", "host")).status, 403);
    });

    it("reports scheduler state and per-job last-run timestamps for admins", async () => {
      const { status, json } = await call(server.base, "GET", "/api/jobs/status", "admin");
      assert.equal(status, 200);
      assert.equal(json.success, true);
      assert.equal(typeof json.data.running, "boolean");
      const jobs = json.data.jobs;
      for (const name of ["warmup_precompute", "sachet_poll", "imd_poll", "hold_release", "freshness_check"]) {
        assert.ok(jobs[name], `missing job ${name}`);
        assert.ok("last_run_at" in jobs[name]);
        assert.ok("last_ok_at" in jobs[name]);
        assert.equal(typeof jobs[name].runs, "number");
      }
    });
  });

  describe("validate() middleware", () => {
    it("rejects an invalid device payload with a descriptive 400", async () => {
      const { status, json } = await call(server.base, "POST", "/api/devices", "guest", {
        push_token: "ExponentPushToken[ok]",
        platform: "web",
      });
      assert.equal(status, 400);
      assert.match(json.error, /platform/);
    });

    it("rejects a missing push_token with a descriptive 400", async () => {
      const { status, json } = await call(server.base, "POST", "/api/devices", "guest", {
        platform: "android",
      });
      assert.equal(status, 400);
      assert.match(json.error, /push_token/);
    });
  });
});
