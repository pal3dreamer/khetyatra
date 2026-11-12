import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

// Set before server import (server.ts auto-listens unless NODE_ENV=test).
process.env.NODE_ENV = "test";

const { default: app } = await import("../server.js");
const { ENV } = await import("../config/env.js");
const { hashToken, generateOpaqueToken } = await import("../services/authService.js");

const accessToken = jwt.sign(
  { id: 42, email: "session@test.local", user_type: "guest" },
  ENV.JWT_SECRET,
  { expiresIn: "1h" }
);

let server: Server;
let base: string;

async function call(method: string, path: string, opts: { auth?: boolean; body?: unknown } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(opts.auth ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON */
  }
  return { status: res.status, json };
}

describe("Auth Session Suite (docs/mobile/01 CS-B)", () => {
  before(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(() => server?.close());

  describe("Token primitives", () => {
    it("hashToken is deterministic SHA-256 hex", () => {
      const a = hashToken("some-opaque-token");
      const b = hashToken("some-opaque-token");
      assert.equal(a, b);
      assert.match(a, /^[0-9a-f]{64}$/);
      assert.notEqual(a, hashToken("different-token"));
    });

    it("generateOpaqueToken yields unique 96-char hex strings", () => {
      const t1 = generateOpaqueToken();
      const t2 = generateOpaqueToken();
      assert.match(t1, /^[0-9a-f]{96}$/);
      assert.notEqual(t1, t2);
    });

    it("access tokens carry the standard claims mobile depends on", () => {
      const decoded = jwt.verify(accessToken, ENV.JWT_SECRET) as any;
      assert.equal(decoded.id, 42);
      assert.equal(decoded.user_type, "guest");
      assert.ok(decoded.email);
    });
  });

  describe("POST /auth/refresh", () => {
    it("rejects a missing refresh_token with 400", async () => {
      const { status, json } = await call("POST", "/api/auth/refresh", { body: {} });
      assert.equal(status, 400);
      assert.equal(json.success, false);
    });

    it("rejects an unknown/garbage refresh_token with 401", async () => {
      const { status, json } = await call("POST", "/api/auth/refresh", {
        body: { refresh_token: generateOpaqueToken() },
      });
      assert.equal(status, 401);
      assert.equal(json.success, false);
    });
  });

  describe("POST /auth/logout", () => {
    it("requires authentication", async () => {
      const { status } = await call("POST", "/api/auth/logout", { body: {} });
      assert.equal(status, 401);
    });

    it("succeeds best-effort for an authenticated caller (token revocation is silent)", async () => {
      const { status, json } = await call("POST", "/api/auth/logout", {
        auth: true,
        body: { refresh_token: generateOpaqueToken() },
      });
      assert.equal(status, 200);
      assert.equal(json.success, true);
    });
  });

  describe("GET/PATCH /auth/me — profile, not token claims", () => {
    it("requires authentication on both verbs", async () => {
      assert.equal((await call("GET", "/api/auth/me")).status, 401);
      assert.equal((await call("PATCH", "/api/auth/me", { body: { first_name: "X" } })).status, 401);
    });

    it("passes the guard for an authenticated caller (profile load happens after)", async () => {
      // Mock DB has no user row → 404, but never 401/403: the guard contract.
      const { status } = await call("GET", "/api/auth/me", { auth: true });
      assert.notEqual(status, 401);
      assert.notEqual(status, 403);
    });

    it("PATCH rejects empty updates with 400 before touching the database", async () => {
      const { status } = await call("PATCH", "/api/auth/me", { auth: true, body: {} });
      assert.equal(status, 400);
    });
  });

  describe("Password reset flow", () => {
    it("forgot-password requires an email", async () => {
      const { status } = await call("POST", "/api/auth/forgot-password", { body: {} });
      assert.equal(status, 400);
    });

    it("forgot-password always answers with the same generic message (no account enumeration)", async () => {
      const { status, json } = await call("POST", "/api/auth/forgot-password", {
        body: { email: "definitely-not-registered@example.org" },
      });
      assert.equal(status, 200);
      assert.equal(json.success, true);
      assert.match(String(json.data.message), /If an account exists/i);
    });

    it("reset-password validates input", async () => {
      assert.equal((await call("POST", "/api/auth/reset-password", { body: {} })).status, 400);
      const bad = await call("POST", "/api/auth/reset-password", {
        body: { token: generateOpaqueToken(), password: "short" },
      });
      assert.equal(bad.status, 400);
    });

    it("reset-password rejects an unknown/expired code with 400", async () => {
      const { status, json } = await call("POST", "/api/auth/reset-password", {
        body: { token: generateOpaqueToken(), password: "long-enough-password" },
      });
      assert.equal(status, 400);
      assert.match(String(json.error), /invalid or has expired/i);
    });
  });

  /*
   * Full rotation happy-path (login → refresh → old token rejected → logout →
   * refresh rejected) requires a live Supabase (reads are skipped in mock mode).
   * Verified manually against staging during the Phase 1 gate — see
   * docs/mobile/04_delivery_roadmap.md Phase 1 checklist.
   */
});
