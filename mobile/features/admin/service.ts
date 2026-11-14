import { apiGet, apiPost } from "@/core/api";
import type { EscrowRow } from "@/features/host/service";
import { normalizeBooking, type Booking } from "@khetyatra/shared";

/**
 * Admin console endpoints (docs/mobile/03 §2.7, F8).
 *
 * Every money-or-truth endpoint here is `requireAdmin` on the server
 * (CS-A): moderation decisions, escrow release/refund and the scheduler
 * status. The client is a view, not an authority.
 */

export type ModerationDecision = "confirm" | "reject" | "request_info";

export interface ReportRow {
  id: number;
  report_code?: string;
  photo_url: string;
  claimed_type: string;
  location_name?: string;
  details?: string;
  credibility_score: number;
  score_band: "low" | "medium" | "high";
  status: string;
  reported_at?: string;
  device_lat?: number;
  device_lng?: number;
  photo_exif_lat?: number | null;
  photo_exif_lng?: number | null;
  photo_exif_time?: string | null;
  moderator_note?: string | null;
  user_id?: number | null;
  users?: { first_name?: string; last_name?: string; email?: string; phone_number?: string } | null;
  report_signals?: ReportSignal[];
}

export interface ReportSignal {
  id?: number;
  signal_name: string;
  signal_value: string;
  weight: number;
  score_points: number;
  description?: string | null;
}

export interface JobsStatus {
  running: boolean;
  jobs: Record<string, { last_run_at: string | null; last_ok_at: string | null; last_error: string | null; runs: number }>;
}

const rows = <T,>(res: any): T[] => (Array.isArray(res?.data) ? (res.data as T[]) : []);

export const adminService = {
  /** The moderation queue — highest credibility first (server ordering). */
  async reports(
    status: "pending_moderation" | "confirmed" | "rejected" | "all" = "pending_moderation",
    opts: { limit?: number; offset?: number } = {}
  ): Promise<ReportRow[]> {
    const res = await apiGet("/reports", {
      query: { status, limit: opts.limit, offset: opts.offset },
    });
    return rows<ReportRow>(res);
  },

  async reportDetail(id: string | number): Promise<ReportRow> {
    const res = await apiGet(`/reports/${encodeURIComponent(String(id))}`);
    return res.data as ReportRow;
  },

  /** Confirm / reject / request more info — with a reason for the audit log. */
  async decide(id: string | number, decision: ModerationDecision, reason: string): Promise<void> {
    await apiPost(`/reports/${encodeURIComponent(String(id))}/decision`, { decision, reason });
  },

  /** Every booking on the platform (no scope filter for admins). */
  async allBookings(
    opts: { status?: string; limit?: number; offset?: number } = {}
  ): Promise<Booking[]> {
    const res = await apiGet("/bookings", {
      query: { status: opts.status, limit: opts.limit, offset: opts.offset },
    });
    return rows<any>(res).map(normalizeBooking);
  },

  /** The full escrow ledger (admin scope returns every row, CS-A). */
  async escrow(): Promise<EscrowRow[]> {
    const res = await apiGet("/escrow");
    return rows<EscrowRow>(res);
  },

  /** Release the stay amount to the host after a safe check-in. */
  async release(paymentId: number, note?: string): Promise<void> {
    await apiPost(`/escrow/${paymentId}/release`, { note });
  },

  /** 100% emergency refund when an official alert covers the stay. */
  async refund(paymentId: number, reason?: string): Promise<void> {
    await apiPost(`/escrow/${paymentId}/refund`, { reason });
  },

  /** Scheduler liveness for the system section (admin-only). */
  async jobsStatus(): Promise<JobsStatus> {
    const res = await apiGet<JobsStatus>("/jobs/status");
    return res.data as JobsStatus;
  },
};
