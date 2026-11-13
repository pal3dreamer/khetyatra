/**
 * Fee maths, shared by the booking card, the checkout screen and the mobile
 * order summary.
 *
 * **The server quote is authoritative.** The backend computes
 *   stay        = nightly_rate × nights × guests
 *   platformFee = round(stay × PLATFORM_FEE_RATE)
 *   total       = stay + platformFee
 * and that exact total becomes the Razorpay order amount. This module
 * mirrors that model so the client can *predict* the number and flag a
 * mismatch (`pricingDiscrepancy`) rather than ever override the server.
 *
 * Note: the web app still uses an older model (₹150/night service fee + 12%
 * tax). Aligning the web app is a follow-up PR, outside the Phase 1–4 freeze
 * (docs/mobile/04 Phase 3 gate).
 */
export const PLATFORM_FEE_RATE = 0.05;

export interface Quote {
  nights: number;
  guests: number;
  /** Nightly rate × nights × guests. */
  stay: number;
  /** Platform fee — 5% of the stay amount. */
  platformFee: number;
  total: number;
}

/**
 * Nights between two yyyy-mm-dd dates, mirroring the server.
 * The server floors this at 1 (a stay is always at least one night) and uses
 * `ceil`, so a partial night still counts.
 */
export function bookingNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 1;
  const ms = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  if (Number.isNaN(ms)) return 1;
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

/** Priced per night, per person — the same shape as the server quote. */
export function quote(
  pricePerNight: number,
  nights: number,
  guests: number = 1
): Quote {
  const safeNights = Math.max(1, Math.floor(nights) || 1);
  const safeGuests = Math.max(1, Math.floor(guests) || 1);
  const rate = Number.isFinite(pricePerNight) ? pricePerNight : 0;
  const stay = rate * safeNights * safeGuests;
  const platformFee = Math.round(stay * PLATFORM_FEE_RATE);
  return {
    nights: safeNights,
    guests: safeGuests,
    stay,
    platformFee,
    total: stay + platformFee,
  };
}

/**
 * Map the server's quote payload onto the shared shape.
 *
 * The backend returns:
 *   { nights, guests, nightlyRate, maxGuests, availableSeats,
 *     stay_amount, platform_fee, total_charged }
 */
export function fromServerQuote(raw: any): Quote {
  const stay = Number(raw?.stay_amount ?? raw?.stay ?? 0);
  const platformFee = Number(raw?.platform_fee ?? raw?.platformFee ?? 0);
  const total = Number(raw?.total_charged ?? raw?.total ?? stay + platformFee);
  return {
    nights: Number(raw?.nights ?? 1),
    guests: Number(raw?.guests ?? 1),
    stay,
    platformFee,
    total,
  };
}

/**
 * Compare a client-side prediction against the server's authoritative total.
 * `null` means they agree; otherwise the caller must show the server number.
 */
export function pricingDiscrepancy(
  serverTotal: number,
  clientQuote: Quote,
  tolerance = 1
): { differs: boolean; delta: number } | null {
  if (!Number.isFinite(serverTotal)) return null;
  const delta = serverTotal - clientQuote.total;
  if (Math.abs(delta) <= tolerance) return null;
  return { differs: true, delta };
}
