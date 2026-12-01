import { ApiError, apiDelete, apiGet, apiPost } from "@/core/api";
import {
  normalizeAvailabilityMonth,
  normalizeBooking,
  normalizeFarm,
  normalizeWarning,
  type AvailabilityMonth,
  type Booking,
  type Farm,
  type Warning,
} from "@khetyatra/shared";

/**
 * Farm endpoints (docs/mobile/01 §5, §6).
 *
 * The backend paginates with offset paging; `limit` defaults to the server's
 * page size when omitted. Unpaged requests return the whole list (web parity).
 */
export interface FarmFilters {
  q?: string;
  state?: string;
  district?: string;
  category?: string;
  host_id?: number;
  min_price?: number;
  max_price?: number;
  sort?: "price_asc" | "price_desc" | "newest";
  near_lat?: number;
  near_lng?: number;
  radius_km?: number;
  amenities?: string[];
  limit?: number;
  offset?: number;
}

export interface Paged<T> {
  items: T[];
  count: number;
  nextOffset: number | null;
  hasMore: boolean;
}

const paged = <T,>(res: any, map: (raw: any) => T): Paged<T> => {
  const data = Array.isArray(res?.data) ? res.data : [];
  return {
    items: data.map(map),
    count: res?.count ?? data.length,
    nextOffset: res?.next_offset ?? null,
    hasMore: res?.next_offset != null,
  };
};

export const farmService = {
  async list(filters: FarmFilters = {}): Promise<Paged<Farm>> {
    const res = await apiGet("/farms", {
      query: {
        q: filters.q,
        state: filters.state,
        district: filters.district,
        category: filters.category,
        host_id: filters.host_id,
        min_price: filters.min_price,
        max_price: filters.max_price,
        sort: filters.sort,
        near_lat: filters.near_lat,
        near_lng: filters.near_lng,
        radius_km: filters.radius_km,
        amenities: filters.amenities?.join(","),
        limit: filters.limit,
        offset: filters.offset,
      },
    });
    return paged<Farm>(res, normalizeFarm);
  },

  async detail(slug: string): Promise<Farm> {
    const res = await apiGet(`/farms/${encodeURIComponent(slug)}`);
    return normalizeFarm(res.data);
  },

  /** Month calendar for the date picker (CS-E). */
  async availabilityMonth(slug: string, month: string): Promise<AvailabilityMonth | null> {
    try {
      const res = await apiGet(`/farms/${encodeURIComponent(slug)}/availability`, {
        query: { month },
      });
      return normalizeAvailabilityMonth(res.data);
    } catch (error) {
      // Older deployments only support range checks. The picker can still
      // open, but must confirm the selected stay with availabilityWindow.
      if (error instanceof ApiError && error.status === 400 &&
          /^checkIn and checkOut query params are required\.?$/i.test(error.message.trim())) {
        return null;
      }
      throw error;
    }
  },

  /** Seat availability for a stay window. */
  async availabilityWindow(
    slug: string,
    checkIn: string,
    checkOut: string
  ): Promise<{ maxGuests: number; bookedGuests: number; availableSeats: number }> {
    const res = await apiGet<Record<string, number>>(
      `/farms/${encodeURIComponent(slug)}/availability`,
      { query: { checkIn, checkOut } }
    );
    const d = (res.data ?? {}) as Record<string, number>;
    return {
      maxGuests: Number(d.maxGuests ?? d.max_guests ?? 0),
      bookedGuests: Number(d.bookedGuests ?? d.booked_guests ?? 0),
      availableSeats: Number(d.availableSeats ?? d.available_seats ?? 0),
    };
  },

  /** Multi-hazard risk for a date (docs/mobile/03 F2). */
  async risk(slug: string, date: string): Promise<any> {
    const res = await apiGet(`/farms/${encodeURIComponent(slug)}/risk`, { query: { date } });
    return res.data;
  },
};

export const bookingService = {
  async list(): Promise<Booking[]> {
    const res = await apiGet("/bookings");
    const data = Array.isArray(res?.data) ? res.data : [];
    return data.map(normalizeBooking);
  },
};

export const warningService = {
  async list(status?: string): Promise<Warning[]> {
    const res = await apiGet("/warnings", { query: { status } });
    const data = Array.isArray(res?.data) ? res.data : [];
    return data.map(normalizeWarning);
  },
};

export const notificationService = {
  async unreadCount(): Promise<number> {
    const res = await apiGet<{ count: number }>("/notifications/unread-count");
    return res.data?.count ?? 0;
  },
};

export const deviceService = {
  /** Register this device for push (CS-C). */
  async register(pushToken: string, platform: "ios" | "android", appVersion?: string) {
    await apiPost("/devices", {
      push_token: pushToken,
      platform,
      app_version: appVersion,
    });
  },
  async unregister(pushToken: string) {
    await apiDelete(`/devices/${encodeURIComponent(pushToken)}`);
  },
};
