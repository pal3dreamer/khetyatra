import { apiGet, apiPatch, apiPost } from "@/core/api";
import { parseDeepLink } from "@/core/deep-links";
import { normalizeNotification, normalizeWarning, type AppNotification, type Warning } from "@khetyatra/shared";

/**
 * Alerts, notifications and the "I'm Safe" acknowledgement.
 *
 * Every endpoint here is JWT-scoped where it acts on the user (CS-A), so the
 * client always sends the bearer token.
 */

export interface WarningFilters {
  status?: string;
  severity?: string;
  limit?: number;
  offset?: number;
}

export interface Paged<T> {
  items: T[];
  nextOffset: number | null;
  hasMore: boolean;
}

const paged = <T,>(res: any, map: (raw: any) => T): Paged<T> => {
  const data = Array.isArray(res?.data) ? res.data : [];
  return {
    items: data.map(map),
    nextOffset: res?.next_offset ?? null,
    hasMore: res?.next_offset != null,
  };
};

export const warningService = {
  async list(filters: WarningFilters = {}): Promise<Paged<Warning>> {
    const res = await apiGet("/warnings", {
      query: {
        status: filters.status,
        severity: filters.severity,
        limit: filters.limit,
        offset: filters.offset,
      },
    });
    return paged<Warning>(res, normalizeWarning);
  },

  /** The safety picture for the guest's own area. */
  async safetyQuery(params: {
    state: string;
    district: string;
    latitude?: number;
    longitude?: number;
    date?: string;
    farmId?: number;
  }) {
    const res = await apiGet("/safety/query", {
      query: {
        state: params.state,
        district: params.district,
        latitude: params.latitude,
        longitude: params.longitude,
        date: params.date,
        farm_id: params.farmId,
      },
    });
    return res.data;
  },

  /** Source freshness — read-only, shown on the Live dashboard. */
  async sourceHealth() {
    const res = await apiGet("/safety/sources/health");
    return res.data;
  },

  /**
   * "I'm Safe" — attributable to a real account (CS-A).
   *
   * The server branches on the path param: a numeric value targets a single
   * `alert_deliveries` row, anything else marks every delivery addressed to
   * this user as acknowledged. No endpoint exposes delivery ids, so the id
   * is always sent non-numeric — one person pressing "I'm Safe" is safe for
   * every alert they were sent.
   */
  async acknowledge(alertId: string | number) {
    const raw = String(alertId).trim();
    const param = /^\d+$/.test(raw) ? `warning-${raw}` : raw;
    const res = await apiPost(`/safety/alerts/${encodeURIComponent(param)}/ack`);
    return res.data;
  },

  /**
   * Acknowledge straight from a push action button (F6.4): the payload only
   * carries the deep link, so the warning id is parsed out of it.
   */
  async acknowledgeFromPush(deepLink: string): Promise<boolean> {
    const target = parseDeepLink(deepLink);
    if (target.type !== "warning") return false;
    await this.acknowledge(target.idOrCode);
    return true;
  },
};

export const notificationService = {
  async list(opts: { unread?: boolean; limit?: number; offset?: number } = {}): Promise<Paged<AppNotification>> {
    const res = await apiGet("/notifications", {
      query: {
        unread: opts.unread ? 1 : undefined,
        limit: opts.limit,
        offset: opts.offset,
      },
    });
    return paged<AppNotification>(res, normalizeNotification);
  },

  async unreadCount(): Promise<number> {
    const res = await apiGet<{ count: number }>("/notifications/unread-count");
    return res.data?.count ?? 0;
  },

  async markRead(id: number) {
    const res = await apiPatch(`/notifications/${id}/read`);
    return res.data;
  },

  async markAllRead() {
    const res = await apiPost("/notifications/read-all");
    return res.data;
  },
};

export const reportService = {
  /** The verified-report feed for the Live dashboard. */
  async listConfirmed(limit = 20) {
    const res = await apiGet("/reports", { query: { status: "confirmed", limit } });
    const data = Array.isArray(res?.data) ? res.data : [];
    return data;
  },
};
