/**
 * Single source of truth for fee maths, shared by the booking card, the
 * checkout screen and the mobile order summary.
 *
 * The server quote is authoritative (docs/mobile/03 F3) — this exists so the
 * client can *predict* the number and flag a discrepancy, never to override it.
 */
export const SERVICE_FEE_PER_NIGHT = 150;
export const TAX_RATE = 0.12;

export interface Quote {
  nights: number;
  stay: number;
  serviceFee: number;
  taxes: number;
  total: number;
}

/** Priced per night, per person. */
export function quote(pricePerNight: number, nights: number, guests: number = 1): Quote {
  const stay = pricePerNight * nights * Math.max(1, guests);
  const serviceFee = SERVICE_FEE_PER_NIGHT * nights;
  const taxes = Math.round(stay * TAX_RATE);
  return { nights, stay, serviceFee, taxes, total: stay + serviceFee + taxes };
}

/**
 * Compare a client-side quote against the server's authoritative total.
 * `null` means they agree; otherwise the caller should show the server number.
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
