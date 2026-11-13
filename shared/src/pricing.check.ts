/**
 * Self-check for the money path and the shared vocabulary.
 *
 * Run with: npm run check -w shared   (or npm test at the repo root)
 *
 * Plain `node:assert` on purpose: the shared package has no test framework
 * dependency, so both the web app and CI can run it with zero install cost.
 */
import assert from "node:assert/strict";

import { PLATFORM_FEE_RATE, quote, pricingDiscrepancy, fromServerQuote, bookingNights } from "./pricing.ts";
import { nightsBetween, addDays, monthBounds, todayISO } from "./dates.ts";
import { RISK_LEVELS, isRebookingEligible, isElevated, HAZARD_LABELS } from "./risk.ts";
import {
  normalizeFarm,
  normalizeBooking,
  normalizeWarning,
  normalizeNotification,
  normalizeUser,
  normalizeAvailabilityMonth,
} from "./normalizers.ts";

// ── nightsBetween ───────────────────────────────────────────────────────────
assert.equal(nightsBetween("2026-09-15", "2026-09-18"), 3);
assert.equal(nightsBetween("2026-09-15", "2026-09-15"), 0, "same day is zero nights");
assert.equal(nightsBetween("2026-09-18", "2026-09-15"), 0, "reversed range never goes negative");
assert.equal(nightsBetween("", "2026-09-18"), 0, "missing date is zero, not NaN");
assert.equal(nightsBetween("not-a-date", "2026-09-18"), 0, "unparseable date is zero, not NaN");

// ── date helpers ────────────────────────────────────────────────────────────
assert.equal(addDays("2026-09-15", 3), "2026-09-18");
assert.equal(addDays("2026-02-28", 1), "2026-03-01", "month rollover");
assert.equal(addDays("not-a-date", 1), "not-a-date", "invalid input is returned unchanged");
assert.equal(todayISO(new Date("2026-09-15T10:00:00Z")), "2026-09-15");
assert.deepEqual(monthBounds("2027-02"), { start: "2027-02-01", end: "2027-02-28", days: 28 });
assert.deepEqual(monthBounds("2028-02"), { start: "2028-02-01", end: "2028-02-29", days: 29 }, "leap year");

// ── quote (mirrors the server: stay + 5% platform fee) ──────────────────────
const q = quote(4500, 3);
assert.equal(q.stay, 13_500);
assert.equal(q.platformFee, Math.round(13_500 * PLATFORM_FEE_RATE));
assert.equal(q.platformFee, 675, "5% of 13,500");
assert.equal(q.total, q.stay + q.platformFee);
assert.equal(q.total, 14_175, "the amount the backend charges");

// The fee is a percentage of the stay — not a flat per-night charge.
const twoGuests = quote(4500, 3, 2);
assert.equal(twoGuests.stay, 27_000);
assert.equal(twoGuests.platformFee, Math.round(27_000 * PLATFORM_FEE_RATE));

// A stay is always at least one night, and always at least one guest.
assert.equal(quote(4500, 0).nights, 1, "the server floors nights at 1");
assert.equal(quote(4500, 3, 0).guests, 1, "the server floors guests at 1");
assert.equal(quote(4500, 3, 0).stay, quote(4500, 3, 1).stay);

// ── bookingNights mirrors the server's ceil-based count ─────────────────────
assert.equal(bookingNights("2026-09-15", "2026-09-18"), 3);
assert.equal(bookingNights("2026-09-15", "2026-09-16"), 1);
assert.equal(bookingNights("2026-09-15", "2026-09-15"), 1, "the server floors at 1");
assert.equal(bookingNights("", "2026-09-18"), 1);
assert.equal(bookingNights("2026-09-18", "2026-09-15"), 1, "a reversed range never goes below 1");

// ── the server quote is the one that matters ────────────────────────────────
const serverQuote = fromServerQuote({
  nights: 3,
  guests: 2,
  nightlyRate: 4500,
  maxGuests: 10,
  availableSeats: 4,
  stay_amount: 27_000,
  platform_fee: 1350,
  total_charged: 28_350,
});
assert.equal(serverQuote.stay, 27_000);
assert.equal(serverQuote.platformFee, 1350);
assert.equal(serverQuote.total, 28_350);

// The client prediction matches the server for a normal stay.
const predicted = quote(4500, 3, 2);
assert.equal(pricingDiscrepancy(serverQuote.total, predicted), null, "client and server agree");

// ── pricing discrepancy (server quote is authoritative) ──────────────────────
assert.equal(pricingDiscrepancy(q.total, q), null, "matching totals agree");
assert.equal(pricingDiscrepancy(q.total + 0.5, q), null, "within the ₹1 tolerance agrees");
const diff = pricingDiscrepancy(q.total + 50, q);
assert.ok(diff?.differs, "a ₹50 gap is beyond the default tolerance");
assert.equal(diff?.delta, 50);
assert.equal(pricingDiscrepancy(q.total + 50, q, 100), null, "an explicit wider tolerance can absorb it");
assert.equal(pricingDiscrepancy(NaN, q), null, "a non-finite server total is not a discrepancy");

// ── risk vocabulary ─────────────────────────────────────────────────────────
assert.equal(RISK_LEVELS[0].name, "Green");
assert.equal(RISK_LEVELS[3].name, "Red");
assert.equal(isElevated(0), false);
assert.equal(isElevated(1), true);
assert.equal(isRebookingEligible(1), false, "Yellow does not unlock rebooking");
assert.equal(isRebookingEligible(2), true, "Orange unlocks rebooking");
assert.equal(isRebookingEligible(3), true, "Red unlocks rebooking");
assert.ok(Object.values(HAZARD_LABELS).length === 5, "all five hazards are labelled");

// ── normalizers ─────────────────────────────────────────────────────────────
const farm = normalizeFarm({
  id: 7,
  title: "Himalayan Organic Orchard",
  slug: "himalayan-organic-orchard",
  state: "Uttarakhand",
  district: "Nainital",
  subdistrict: "Bhimtal",
  category: "Organic Farm",
  nightly_rate: 4500,
  max_guests: 12,
  description: "Apple orchards above the clouds.",
  images: ["https://example.test/a.jpg"],
  amenities: ["Wi-Fi", "Organic produce"],
  users: { first_name: "Rohit", last_name: "Bisht" },
});
assert.equal(farm.slug, "himalayan-organic-orchard");
assert.equal(farm.location, "Bhimtal, Nainital, Uttarakhand");
assert.equal(farm.pricePerNight, 4500);
assert.equal(farm.maxGuests, 12);
assert.equal(farm.host, "Rohit Bisht");
assert.equal(farm.amenities.length, 2);

// A missing row must not crash a list render.
const bare = normalizeFarm({});
assert.equal(bare.name, "Farmstay");
assert.equal(bare.pricePerNight, 4500, "falls back to the default nightly rate");
assert.equal(bare.maxGuests, 10);
assert.deepEqual(bare.images, []);

const booking = normalizeBooking({
  id: 42,
  current_status: "Confirmed",
  stay_start_date: "2026-09-15",
  stay_end_date: "2026-09-18",
  total_guests: 2,
  total_amount: 27000,
  farms: { slug: "himalayan-organic-orchard", title: "Himalayan Organic Orchard" },
});
assert.equal(booking.status, "Confirmed");
assert.equal(booking.checkIn, "2026-09-15");
assert.equal(booking.guests, 2);
assert.equal(booking.total, 27000);
assert.equal(booking.farmSlug, "himalayan-organic-orchard");

const warning = normalizeWarning({
  id: 9,
  warning_code: "WRN-AUTO-1234",
  severity: "High",
  impact_radius_km: 20,
  farms: { slug: "himalayan-organic-orchard", title: "Himalayan Organic Orchard" },
  issued_at: "2026-09-15T10:00:00Z",
});
assert.equal(warning.id, "WRN-AUTO-1234");
assert.equal(warning.impactRadiusKm, 20);
assert.equal(warning.affectedFarmsCount, 2, "a wide radius implies more affected farms");

const notification = normalizeNotification({
  id: 5,
  title: "Orange Alert",
  message_content: "Heavy rainfall expected.",
  severity: "warning",
  is_read: false,
  dispatched_at: "2026-09-15T10:00:00Z",
});
assert.equal(notification.isRead, false);
assert.equal(notification.message, "Heavy rainfall expected.");
assert.equal(notification.severity, "warning");

const user = normalizeUser({
  id: 3,
  email: "guest@example.test",
  user_type: "guest",
  is_verified: true,
});
assert.equal(user.user_type, "guest");
assert.equal(user.is_verified, true);

const month = normalizeAvailabilityMonth({
  month: "2026-09",
  max_guests: 10,
  days: [{ date: "2026-09-01", status: "available", price: 4500 }],
});
assert.equal(month.month, "2026-09");
assert.equal(month.days[0]?.status, "available");
assert.equal(month.days[0]?.price, 4500);

console.log("shared checks passed");
