import { apiGet, apiPatch, apiPost } from "@/core/api";
import { farmService, type Paged } from "@/features/farms/service";
import { normalizeBooking, type Booking, type Farm, type Warning } from "@khetyatra/shared";

/**
 * Host console endpoints (docs/mobile/03 §2.6, F7).
 *
 * The server scopes everything by the caller's own id — `GET /farms?host_id=`,
 * bookings filtered to `farms.host_id`, escrow scoped by CS-A — so the client
 * never decides what a host may see.
 */

export interface CreateFarmPayload {
  title: string;
  description: string;
  state: string;
  district: string;
  subdistrict?: string;
  category?: string;
  nightly_rate: number;
  max_guests?: number;
  latitude?: number;
  longitude?: number;
  amenities?: string[];
  images?: string[];
}

export interface ManualWarningPayload {
  farm_id?: number;
  title: string;
  description?: string;
  severity?: "Low" | "Medium" | "High" | "Critical";
  epicenter_lat: number;
  epicenter_lng: number;
  impact_radius_km?: number;
  duration_hours?: number;
}

/** One row of the escrow ledger (payments joined to booking + farm). */
export interface EscrowRow {
  id: number;
  payment_code?: string;
  stay_amount: number;
  platform_fee: number;
  total_charged: number;
  escrow_status: string;
  created_at?: string;
  bookings?: {
    id?: number;
    guest_id?: number;
    current_status?: string;
    check_in_date?: string;
    check_out_date?: string;
    total_amount?: number;
    farms?: { title?: string; slug?: string; host_id?: number };
    users?: { first_name?: string; last_name?: string; email?: string };
  } | null;
}

const rows = <T,>(res: any): T[] => (Array.isArray(res?.data) ? (res.data as T[]) : []);

export const hostService = {
  /** The host's own listings. */
  async myFarms(hostId: number): Promise<Paged<Farm>> {
    return farmService.list({ host_id: hostId, limit: 50 });
  },

  async createFarm(payload: CreateFarmPayload): Promise<Farm> {
    const res = await apiPost<Farm>("/farms", payload);
    return res.data as Farm;
  },

  /** Inline seat-capacity edit from the dashboard (server clamps the value). */
  async updateCapacity(slug: string, maxGuests: number): Promise<Farm> {
    const res = await apiPatch<Farm>(`/farms/${encodeURIComponent(slug)}/capacity`, {
      max_guests: maxGuests,
    });
    return res.data as Farm;
  },

  /** Bookings for the host's own farms (server-scoped). */
  async bookings(): Promise<Booking[]> {
    const res = await apiGet("/bookings");
    return rows<any>(res).map(normalizeBooking);
  },

  /** Escrow ledger scoped to the host's farms (CS-A). */
  async escrow(): Promise<EscrowRow[]> {
    const res = await apiGet("/escrow");
    return rows<EscrowRow>(res);
  },

  /** Manual broadcast (F7) — hosts and admins only (requireHost). */
  async issueWarning(payload: ManualWarningPayload): Promise<Warning> {
    const res = await apiPost<any>("/warnings/manual", payload);
    return res.data;
  },

  /** Only the owning host or an admin may revoke (server-enforced). */
  async revokeWarning(idOrCode: string): Promise<void> {
    await apiPost(`/warnings/${encodeURIComponent(idOrCode)}/revoke`);
  },
};
