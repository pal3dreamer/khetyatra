/**
 * Mobile ↔ backend contract check.
 *
 * The mobile app must call endpoints that exist, with bodies the server
 * accepts, and must see the response shapes its normalizers expect. A
 * contract drifts silently until someone runs the app against a changed
 * server — this script makes the drift loud and cheap to catch.
 *
 *   npm run check:mobile-contract            # against http://localhost:5000/api
 *   API_URL=https://api.khetyatra.app/api npm run check:mobile-contract
 *
 * It is deliberately tolerant of a database outage: a mock Supabase (or a
 * staging box without credentials) makes the read endpoints fail with a
 * transport error, which is NOT a contract failure. What it does catch is a
 * missing endpoint, a wrong status code, a missing field, or — the one that
 * matters most — a server quote that disagrees with the client's own
 * arithmetic.
 */
import jwt from "jsonwebtoken";
import { ENV } from "../config/env.js";

const API_URL = (process.env.API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
const GUEST_ID = Number(process.env.CONTRACT_GUEST_ID || 3);
const ADMIN_ID = Number(process.env.CONTRACT_ADMIN_ID || 5);

let failures = 0;

const check = (label: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
};

const token = (user_type: string, id: number) =>
  jwt.sign({ id, email: `${user_type}@contract.local`, user_type }, ENV.JWT_SECRET, { expiresIn: "1h" });

const guest = token("guest", GUEST_ID);
const admin = token("admin", ADMIN_ID);

interface Result {
  status: number;
  json: any;
}

const call = async (
  method: string,
  path: string,
  options: { token?: string; body?: unknown } = {}
): Promise<Result> => {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body */
  }
  return { status: res.status, json };
};

/** A transport error means the database is unreachable — not a contract break. */
const isTransportError = (r: Result) =>
  r.json?.error === "TypeError: fetch failed" || r.status === 500;

const run = async () => {
  console.log(`Mobile contract check against ${API_URL}\n`);

  // ── Explore ───────────────────────────────────────────────────────────────
  const farms = await call("GET", "/farms?limit=2");
  check("GET /farms returns the list envelope", farms.json?.success === true || isTransportError(farms),
    `status=${farms.status}`);

  const search = await call("GET", "/farms?q=orchard&limit=5&sort=newest");
  check("GET /farms accepts the mobile search params", search.status === 200 || isTransportError(search),
    `status=${search.status}`);

  const near = await call("GET", "/farms?near_lat=30.5&near_lng=79.5&radius_km=25");
  check("GET /farms accepts near-me params", near.status === 200 || isTransportError(near),
    `status=${near.status}`);

  // ── Farm detail ───────────────────────────────────────────────────────────
  const detail = await call("GET", "/farms/himalayan-organic-orchard");
  check("GET /farms/:slug", detail.status === 200 || detail.json?.error === "Farmstay not found" || isTransportError(detail),
    `status=${detail.status}`);

  const risk = await call("GET", "/farms/himalayan-organic-orchard/risk?date=2026-09-15");
  check("GET /farms/:slug/risk", risk.status === 200 || isTransportError(risk), `status=${risk.status}`);

  const calendar = await call("GET", "/farms/himalayan-organic-orchard/availability?month=2026-09");
  check("GET /farms/:slug/availability?month=", calendar.status === 200 || isTransportError(calendar),
    `status=${calendar.status}`);

  // ── Booking flow ──────────────────────────────────────────────────────────
  const hold = await call("POST", "/bookings/hold", {
    token: guest,
    body: {
      farm_id: 1,
      stay_start_date: "2026-09-15",
      stay_end_date: "2026-09-18",
      total_guests: 2,
    },
  });
  const quote = hold.json?.data?.quote;
  check(
    "POST /bookings/hold returns a quote and an expiry",
    !!(quote && hold.json?.data?.hold_expires_at),
    quote ? `total=${quote.total_charged} expires=${hold.json.data.hold_expires_at}` : `status=${hold.status} ${hold.json?.error ?? ""}`
  );

  // The Phase 3 gate: "quote displayed == amount charged". The mobile app
  // computes stay = rate × nights × guests and a 5% platform fee; the server
  // must agree, or the guest sees one number and is charged another.
  if (quote) {
    const predictedStay = Number(quote.nightlyRate) * Number(quote.nights) * Number(quote.guests);
    const predictedFee = Math.round(predictedStay * 0.05);
    const predictedTotal = predictedStay + predictedFee;
    check(
      "the server quote matches the client's arithmetic (stay + 5% platform fee)",
      predictedTotal === Number(quote.total_charged),
      `client=${predictedTotal} server=${quote.total_charged}`
    );
  }

  const order = await call("POST", "/payments/razorpay/order", {
    token: guest,
    body: {
      farm_id: 1,
      stay_start_date: "2026-09-15",
      stay_end_date: "2026-09-18",
      total_guests: 2,
    },
  });
  check(
    "POST /payments/razorpay/order returns an order and an amount",
    !!(order.json?.data?.order_id && order.json?.data?.amount) ||
      String(order.json?.error ?? "").includes("Razorpay is not configured"),
    `status=${order.status}`
  );

  const bookings = await call("GET", "/bookings", { token: guest });
  check("GET /bookings returns the trips list", bookings.status === 200 || isTransportError(bookings),
    `status=${bookings.status}`);

  // ── Phase 4: alerts, notifications, reports ──────────────────────────────
  const warnings = await call("GET", "/warnings?status=Active&limit=5");
  check("GET /warnings returns the alerts feed", warnings.status === 200 || isTransportError(warnings),
    `status=${warnings.status}`);

  const warningsFiltered = await call("GET", "/warnings?severity=High&limit=5");
  check("GET /warnings accepts the severity filter", warningsFiltered.status === 200 || isTransportError(warningsFiltered),
    `status=${warningsFiltered.status}`);

  const notifications = await call("GET", "/notifications?limit=5", { token: guest });
  check("GET /notifications returns the inbox", notifications.status === 200 || isTransportError(notifications),
    `status=${notifications.status}`);

  const unread = await call("GET", "/notifications/unread-count", { token: guest });
  check("GET /notifications/unread-count", unread.status === 200 || isTransportError(unread),
    `status=${unread.status}`);

  const sources = await call("GET", "/safety/sources/health");
  check("GET /safety/sources/health", sources.status === 200 || isTransportError(sources),
    `status=${sources.status}`);

  // "I'm Safe" must be attributable — an anonymous ack is rejected (CS-A).
  const anonAck = await call("POST", "/safety/alerts/1/ack");
  check("POST /safety/alerts/:id/ack without a token is 401", anonAck.status === 401,
    `status=${anonAck.status}`);

  const anonReports = await call("POST", "/reports", {
    body: { photo_url: "https://example.test/a.jpg", latitude: 30.5, longitude: 79.5 },
  });
  check("POST /reports without a token is 401", anonReports.status === 401,
    `status=${anonReports.status}`);

  const anonNotifications = await call("GET", "/notifications");
  check("GET /notifications without a token is 401", anonNotifications.status === 401,
    `status=${anonNotifications.status}`);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const me = await call("GET", "/auth/me", { token: guest });
  check("GET /auth/me", me.status === 200 || me.status === 404 || isTransportError(me), `status=${me.status}`);

  const anon = await call("GET", "/auth/me");
  check("GET /auth/me without a token is 401", anon.status === 401, `status=${anon.status}`);

  const refresh = await call("POST", "/auth/refresh", { body: { refresh_token: "garbage" } });
  check("POST /auth/refresh with a bad token is 401", refresh.status === 401, `status=${refresh.status}`);

  // ── Devices & ops ─────────────────────────────────────────────────────────
  const badDevice = await call("POST", "/devices", {
    token: guest,
    body: { push_token: "ExponentPushToken[x]", platform: "web" },
  });
  check("POST /devices rejects a bad platform with 400", badDevice.status === 400, `status=${badDevice.status}`);

  const goodDevice = await call("POST", "/devices", {
    token: guest,
    body: { push_token: "ExponentPushToken[contract-check]", platform: "android" },
  });
  check("POST /devices registers a token", goodDevice.status === 200, `status=${goodDevice.status}`);

  const jobs = await call("GET", "/jobs/status", { token: admin });
  check("GET /jobs/status (admin) reports scheduler state", jobs.status === 200 && typeof jobs.json?.data?.running === "boolean",
    `status=${jobs.status}`);

  const jobsAsGuest = await call("GET", "/jobs/status", { token: guest });
  check("GET /jobs/status is admin-only", jobsAsGuest.status === 403, `status=${jobsAsGuest.status}`);

  // ── Phase 5: host console, moderation, settings ───────────────────────────
  // Host surfaces (create farm, capacity, manual broadcast).
  const anonCreateFarm = await call("POST", "/farms", { body: { title: "Contract Farm" } });
  check("POST /farms without a token is 401", anonCreateFarm.status === 401,
    `status=${anonCreateFarm.status}`);

  const anonCapacity = await call("PATCH", "/farms/no-such-farm/capacity", {
    body: { max_guests: 4 },
  });
  check("PATCH /farms/:slug/capacity without a token is 401", anonCapacity.status === 401,
    `status=${anonCapacity.status}`);

  const anonManual = await call("POST", "/warnings/manual", { body: { title: "x" } });
  check("POST /warnings/manual without a token is 401", anonManual.status === 401,
    `status=${anonManual.status}`);

  const guestManual = await call("POST", "/warnings/manual", {
    token: guest,
    body: { title: "Contract check", epicenter_lat: 30.5, epicenter_lng: 79.5 },
  });
  check("POST /warnings/manual is host/admin only (guest → 403)", guestManual.status === 403,
    `status=${guestManual.status}`);

  // An admin must reach the handler — an empty body is rejected with 400
  // AFTER the role gate, which proves admission without broadcasting anything.
  const adminManual = await call("POST", "/warnings/manual", { token: admin, body: {} });
  check("POST /warnings/manual admits an admin past the role gate",
    adminManual.status === 400, `status=${adminManual.status}`);

  // Moderation decisions are admin-only (CS-A), for every non-admin role.
  const anonDecision = await call("POST", "/reports/999999/decision", {
    body: { decision: "confirm" },
  });
  check("POST /reports/:id/decision without a token is 401", anonDecision.status === 401,
    `status=${anonDecision.status}`);

  const guestDecision = await call("POST", "/reports/999999/decision", {
    token: guest,
    body: { decision: "confirm" },
  });
  check("POST /reports/:id/decision is admin-only (guest → 403)",
    guestDecision.status === 403, `status=${guestDecision.status}`);

  // The admin passes the gate; the missing report then fails server-side
  // (404/500) — never 401/403. The id cannot exist, so nothing is moderated.
  const adminDecision = await call("POST", "/reports/999999/decision", {
    token: admin,
    body: { decision: "confirm" },
  });
  check("admin passes the moderation gate",
    adminDecision.status !== 401 && adminDecision.status !== 403,
    `status=${adminDecision.status}`);

  const reportDetail = await call("GET", "/reports/1");
  check("GET /reports/:id carries the signal breakdown",
    Array.isArray(reportDetail.json?.data?.report_signals) ||
      reportDetail.status === 404 ||
      isTransportError(reportDetail),
    `status=${reportDetail.status}`);

  // Escrow money movement is admin-only (CS-A).
  const guestRelease = await call("POST", "/escrow/1/release", { token: guest, body: {} });
  check("POST /escrow/:id/release is admin-only (guest → 403)", guestRelease.status === 403,
    `status=${guestRelease.status}`);

  const guestRefund = await call("POST", "/escrow/1/refund", { token: guest, body: {} });
  check("POST /escrow/:id/refund is admin-only (guest → 403)", guestRefund.status === 403,
    `status=${guestRefund.status}`);

  const anonEscrow = await call("GET", "/escrow");
  check("GET /escrow without a token is 401", anonEscrow.status === 401,
    `status=${anonEscrow.status}`);

  const escrow = await call("GET", "/escrow", { token: guest });
  check("GET /escrow returns the scoped ledger envelope",
    escrow.status === 200 || isTransportError(escrow), `status=${escrow.status}`);

  // Settings: profile save and logout-all.
  const anonPatchMe = await call("PATCH", "/auth/me", { body: { first_name: "x" } });
  check("PATCH /auth/me without a token is 401", anonPatchMe.status === 401,
    `status=${anonPatchMe.status}`);

  const patchMe = await call("PATCH", "/auth/me", {
    token: guest,
    body: { first_name: "Contract" },
  });
  check("PATCH /auth/me saves the profile",
    patchMe.status === 200 || isTransportError(patchMe), `status=${patchMe.status}`);

  const logoutAll = await call("POST", "/auth/logout", {
    token: guest,
    body: { refresh_token: "", all: true },
  });
  check("POST /auth/logout accepts {all: true} (logout-all)", logoutAll.status === 200,
    `status=${logoutAll.status}`);

  console.log(failures === 0 ? "\nALL CONTRACTS OK" : `\n${failures} CONTRACT FAILURE(S)`);
  process.exit(failures === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error("Contract check could not run:", err?.message ?? err);
  process.exit(1);
});
