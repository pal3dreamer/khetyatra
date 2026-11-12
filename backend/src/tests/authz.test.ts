import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

// Must be set before the server module loads: server.ts only auto-listens when
// NODE_ENV !== "test", and we bind our own ephemeral port below.
process.env.NODE_ENV = "test";

const { default: app } = await import("../server.js");
const { ENV } = await import("../config/env.js");
const { applyEscrowScope } = await import("../services/escrowService.js");

const sign = (user_type: string, id = 100) =>
  jwt.sign({ id, email: `${user_type}@test.local`, user_type }, ENV.JWT_SECRET, { expiresIn: "1h" });

const TOKENS = {
  anon: null as string | null,
  guest: sign("guest", 3),
  host: sign("host", 4),
  admin: sign("admin", 5),
};

type Actor = keyof typeof TOKENS;

let server: Server;
let base: string;

async function call(method: string, path: string, actor: Actor, body?: unknown) {
  const token = TOKENS[actor];
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.status;
}

/** Denied actors must get exactly this status; allowed actors must pass the guard. */
function assertDenied(status: number, expected: 401 | 403, label: string) {
  assert.equal(status, expected, `${label}: expected ${expected}, got ${status}`);
}
function assertPassedGuard(status: number, label: string) {
  assert.notEqual(status, 401, `${label}: authenticated actor must not get 401`);
  assert.notEqual(status, 403, `${label}: authorized actor must not get 403`);
}

describe("Authorization Matrix (docs/mobile/01 CS-A)", () => {
  before(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(() => {
    server?.close();
  });

  describe("GET /escrow — ledger is scoped, never public", () => {
    it("rejects anonymous callers with 401", async () => {
      assertDenied(await call("GET", "/api/escrow", "anon"), 401, "GET /escrow anon");
    });

    it("lets guest, host, and admin past the guard (scope applied in service)", async () => {
      for (const actor of ["guest", "host", "admin"] as Actor[]) {
        assertPassedGuard(await call("GET", "/api/escrow", actor), `GET /escrow ${actor}`);
      }
    });
  });

  describe("POST /escrow/:id/release and /refund — money movement is admin-only", () => {
    for (const action of ["release", "refund"]) {
      it(`${action}: anonymous → 401, guest → 403, host → 403, admin passes guard`, async () => {
        assertDenied(await call("POST", `/api/escrow/1/${action}`, "anon"), 401, `${action} anon`);
        assertDenied(await call("POST", `/api/escrow/1/${action}`, "guest"), 403, `${action} guest`);
        assertDenied(await call("POST", `/api/escrow/1/${action}`, "host"), 403, `${action} host`);
        assertPassedGuard(await call("POST", `/api/escrow/1/${action}`, "admin"), `${action} admin`);
      });
    }
  });

  describe("POST /reports/:id/decision — moderation is admin-only", () => {
    it("anonymous → 401, guest → 403, host → 403, admin passes guard", async () => {
      const body = { decision: "confirm" };
      assertDenied(await call("POST", "/api/reports/1/decision", "anon", body), 401, "decision anon");
      assertDenied(await call("POST", "/api/reports/1/decision", "guest", body), 403, "decision guest");
      assertDenied(await call("POST", "/api/reports/1/decision", "host", body), 403, "decision host");
      assertPassedGuard(await call("POST", "/api/reports/1/decision", "admin", body), "decision admin");
    });
  });

  describe("POST /warnings/:id/revoke — admin or owning host only", () => {
    it("anonymous → 401, guest → 403, host and admin pass guard", async () => {
      assertDenied(await call("POST", "/api/warnings/1/revoke", "anon"), 401, "revoke anon");
      assertDenied(await call("POST", "/api/warnings/1/revoke", "guest"), 403, "revoke guest");
      assertPassedGuard(await call("POST", "/api/warnings/1/revoke", "host"), "revoke host");
      assertPassedGuard(await call("POST", "/api/warnings/1/revoke", "admin"), "revoke admin");
    });
  });

  describe("POST /safety/simulate-alert — TEST alerts are admin-only", () => {
    it("anonymous → 401, guest → 403, host → 403, admin passes guard", async () => {
      const body = { farm_id: 1 };
      assertDenied(await call("POST", "/api/safety/simulate-alert", "anon", body), 401, "simulate anon");
      assertDenied(await call("POST", "/api/safety/simulate-alert", "guest", body), 403, "simulate guest");
      assertDenied(await call("POST", "/api/safety/simulate-alert", "host", body), 403, "simulate host");
      assertPassedGuard(await call("POST", "/api/safety/simulate-alert", "admin", body), "simulate admin");
    });
  });

  describe("Authenticated-only surfaces (demo-user fallbacks removed)", () => {
    const cases: Array<{ method: string; path: string; body?: unknown }> = [
      { method: "POST", path: "/api/safety/alerts/1/ack" },
      { method: "POST", path: "/api/bookings/hold", body: { farm_id: 1, stay_start_date: "2027-01-01", stay_end_date: "2027-01-03", total_guests: 2 } },
      { method: "POST", path: "/api/bookings", body: { farm_id: 1, stay_start_date: "2027-01-01", stay_end_date: "2027-01-03", total_guests: 2 } },
      { method: "POST", path: "/api/reports", body: {} },
      { method: "GET", path: "/api/notifications" },
      { method: "POST", path: "/api/notifications/read-all" },
    ];

    for (const c of cases) {
      it(`${c.method} ${c.path}: anonymous → 401, guest passes guard`, async () => {
        assertDenied(await call(c.method, c.path, "anon", c.body), 401, `${c.path} anon`);
        assertPassedGuard(await call(c.method, c.path, "guest", c.body), `${c.path} guest`);
      });
    }
  });

  describe("applyEscrowScope — pure role scoping (unit)", () => {
    const rows = [
      { id: 1, bookings: { guest_id: 3, farms: { host_id: 4 } } },
      { id: 2, bookings: { guest_id: 9, farms: { host_id: 4 } } },
      { id: 3, bookings: { guest_id: 9, farms: { host_id: 8 } } },
      { id: 4, bookings: null },
    ];

    it("admin sees everything", () => {
      assert.equal(applyEscrowScope(rows, { role: "admin", userId: 5 }).length, 4);
    });

    it("guest sees only own bookings", () => {
      const scoped = applyEscrowScope(rows, { role: "guest", userId: 3 });
      assert.deepEqual(scoped.map((r) => r.id), [1]);
    });

    it("host sees only bookings on own farms", () => {
      const scoped = applyEscrowScope(rows, { role: "host", userId: 4 });
      assert.deepEqual(scoped.map((r) => r.id), [1, 2]);
    });

    it("rows without a booking relationship are excluded for non-admins", () => {
      const scoped = applyEscrowScope(rows, { role: "guest", userId: 9 });
      assert.deepEqual(scoped.map((r) => r.id), [2, 3]);
    });

    it("unknown roles see nothing", () => {
      assert.equal(applyEscrowScope(rows, { role: "nobody", userId: 1 }).length, 0);
    });
  });
});
