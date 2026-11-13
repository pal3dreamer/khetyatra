import { apiGet, apiPost } from "@/core/api";
import { fromServerQuote, type Quote } from "@khetyatra/shared";

/**
 * Booking flow (docs/mobile/03 F2, F3).
 *
 * The server owns every number:
 *   POST /bookings/hold            → seats + an authoritative quote + expiry
 *   POST /payments/razorpay/order   → the order to pay
 *   POST /payments/razorpay/verify  → the booking, funds locked in escrow
 *
 * The client never computes the amount it charges — it shows the server's
 * quote and only uses its own arithmetic as a cross-check.
 */

export interface StayParams {
  farm_id: number;
  stay_start_date: string;
  stay_end_date: string;
  total_guests: number;
}

export interface ServerQuote extends Quote {
  nightlyRate: number;
  maxGuests: number;
  availableSeats: number;
}

export interface HoldResult {
  booking: { id: number; booking_code: string; current_status: string };
  hold_expires_at: string;
  quote: ServerQuote;
}

export interface RazorpayOrder {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  quote: ServerQuote;
}

export interface CabAddOn {
  pickup_location: string;
  pincode: string;
}

export const bookingService = {
  /**
   * Hold seats for 15 minutes.
   * 409 means the seats are gone (someone else booked first) — the caller
   * must refresh the calendar rather than retry blindly.
   */
  async hold(params: StayParams): Promise<HoldResult> {
    const res = await apiPost<any>("/bookings/hold", params);
    const data = res.data ?? {};
    return {
      booking: data.booking ?? {},
      hold_expires_at: data.hold_expires_at ?? "",
      quote: normalizeQuote(data.quote),
    };
  },

  /** Create the Razorpay order for a stay. The amount comes from the server. */
  async createOrder(params: StayParams): Promise<RazorpayOrder> {
    const res = await apiPost<any>("/payments/razorpay/order", params);
    const data = res.data ?? {};
    return {
      order_id: data.order_id,
      amount: Number(data.amount ?? 0),
      currency: data.currency ?? "INR",
      key_id: data.key_id ?? "",
      quote: normalizeQuote(data.quote),
    };
  },

  /** Verify the payment signature and create the booking with funds in escrow. */
  async verifyPayment(params: StayParams & {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    cab?: CabAddOn | null;
  }) {
    const res = await apiPost<any>("/payments/razorpay/verify", {
      farm_id: params.farm_id,
      stay_start_date: params.stay_start_date,
      stay_end_date: params.stay_end_date,
      total_guests: params.total_guests,
      razorpay_order_id: params.razorpay_order_id,
      razorpay_payment_id: params.razorpay_payment_id,
      razorpay_signature: params.razorpay_signature,
      ...(params.cab?.pickup_location
        ? {
            cab_pickup_location: params.cab.pickup_location,
            cab_pincode: params.cab.pincode,
          }
        : {}),
    });
    return res.data;
  },

  /** Weather-aware reschedule (free when an Orange/Red alert covers the stay). */
  async reschedule(
    bookingId: string,
    newStartDate: string,
    newEndDate: string,
    reason?: string
  ) {
    const res = await apiPost<any>(
      `/bookings/${encodeURIComponent(bookingId)}/reschedule`,
      {
        new_start_date: newStartDate,
        new_end_date: newEndDate,
        ...(reason ? { reason } : {}),
      }
    );
    return res.data;
  },

  async list(): Promise<any[]> {
    const res = await apiGet("/bookings");
    return Array.isArray(res?.data) ? res.data : [];
  },

  async detail(id: string) {
    const res = await apiGet(`/bookings/${encodeURIComponent(id)}`);
    return res.data;
  },
};

const normalizeQuote = (raw: any): ServerQuote => {
  const base = fromServerQuote(raw);
  return {
    ...base,
    nightlyRate: Number(raw?.nightlyRate ?? raw?.nightly_rate ?? 0),
    maxGuests: Number(raw?.maxGuests ?? raw?.max_guests ?? 0),
    availableSeats: Number(raw?.availableSeats ?? raw?.available_seats ?? 0),
  };
};
