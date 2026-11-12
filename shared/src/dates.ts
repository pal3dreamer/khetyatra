/**
 * Date and formatting helpers shared by web and mobile.
 *
 * Kept dependency-free and platform-agnostic: no Intl locale assumptions that
 * differ between Node and Hermes, no Date parsing quirks.
 */

const DAY_MS = 86_400_000;

/** Whole nights between two yyyy-mm-dd strings. 0 when either is missing or invalid. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const ms = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  if (Number.isNaN(ms)) return 0;
  return Math.max(0, Math.round(ms / DAY_MS));
}

/** Add `n` days to a yyyy-mm-dd string, returning yyyy-mm-dd. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Today as yyyy-mm-dd in UTC — the same clock the backend uses for "past" days. */
export function todayISO(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** First and last calendar day of a yyyy-mm month (UTC). */
export function monthBounds(month: string): { start: string; end: string; days: number } {
  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthNum = Number(monthStr);
  const start = new Date(Date.UTC(year, monthNum - 1, 1));
  const end = new Date(Date.UTC(year, monthNum, 0));
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    days: end.getUTCDate(),
  };
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0";
  return inr.format(amount);
}

/** Compact date: "15 Sep 2026". */
export function formatDate(date: string): string {
  if (!date) return "";
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
