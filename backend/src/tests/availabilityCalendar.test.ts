import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

// Must be set before the server module loads: server.ts only auto-listens when
// NODE_ENV !== "test", and we bind our own ephemeral port below.
process.env.NODE_ENV = "test";

const { default: app } = await import("../server.js");
const { startServer } = await import("./helpers/server.js");
const { getFarmAvailabilityMonth, parseMonthParam } = await import("../services/farmService.js");
import type { TestServer } from "./helpers/server.js";

let server: TestServer;

describe("CS-E — Availability calendar (docs/mobile/01 §6)", () => {
  const FARM = { id: 1, nightly_rate: null, max_guests: null };

  before(async () => {
    server = await startServer(app);
  });

  after(() => {
    server?.close();
  });

  describe("GET /farms/:slug/availability — request validation", () => {
    it("rejects a malformed month with 400 before any farm lookup", async () => {
      const res = await fetch(`${server.base}/api/farms/does-not-exist/availability?month=bogus`);
      assert.equal(res.status, 400);
      const json = (await res.json()) as any;
      assert.equal(json.success, false);
      assert.match(json.error, /month/);
    });

    it("rejects a missing month/date pair with 400", async () => {
      const res = await fetch(`${server.base}/api/farms/does-not-exist/availability`);
      assert.equal(res.status, 400);
      const json = (await res.json()) as any;
      assert.match(json.error, /month \(YYYY-MM\)/);
    });
  });

  it("returns one row per day for a YYYY-MM month, with defaults applied", async () => {
    const cal = await getFarmAvailabilityMonth(FARM, "2027-03");
    assert.equal(cal.month, "2027-03");
    assert.equal(cal.days.length, 31);
    assert.equal(cal.max_guests, 10); // DEFAULT_MAX_GUESTS
    for (const day of cal.days) {
      assert.match(day.date, /^2027-03-\d{2}$/);
      assert.equal(day.price, 4500); // DEFAULT_NIGHTLY_RATE
      assert.equal(day.status, "available");
    }
  });

  it("marks days before today as past", async () => {
    const cal = await getFarmAvailabilityMonth(FARM, "2020-01");
    const todayStr = new Date().toISOString().split("T")[0];
    const future = cal.days.filter((d: { date: string }) => d.date >= todayStr);
    assert.equal(future.length, 0);
    assert.ok(cal.days.every((d: { status: string }) => d.status === "past"));
  });

  it("accepts an explicit month length (YYYY-MM-DD form validated to month)", async () => {
    const cal = await getFarmAvailabilityMonth(FARM, "2027-02");
    assert.equal(cal.month, "2027-02");
    assert.equal(cal.days.length, 28); // 2027 is not a leap year
  });

  it("rejects malformed months with 400", async () => {
    await assert.rejects(
      () => getFarmAvailabilityMonth(FARM, "2027-13" as string),
      (err: any) => {
        assert.equal(err.status, 400);
        return true;
      }
    );
    await assert.rejects(
      () => getFarmAvailabilityMonth(FARM, "March 2027" as string),
      (err: any) => {
        assert.equal(err.status, 400);
        return true;
      }
    );
  });

  it("validates the month before any database lookup", () => {
    // parseMonthParam is the guard the controller calls first, so a bad month
    // is a 400 even for a slug that does not exist.
    assert.deepEqual(parseMonthParam("2027-03"), { year: 2027, monthNum: 3 });
    assert.deepEqual(parseMonthParam("2027-03-14"), { year: 2027, monthNum: 3 });
    assert.throws(() => parseMonthParam("2027-00"), (err: any) => err.status === 400);
    assert.throws(() => parseMonthParam("nonsense"), (err: any) => err.status === 400);
  });
});
