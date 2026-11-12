/**
 * Additive list pagination (docs/mobile/01 CS-D, amended 2026-11-12).
 *
 * Amended from keyset cursors to offset paging: it preserves each endpoint's
 * existing ORDER BY exactly (web byte-parity), needs no per-table ordering
 * rework, and our tables are small in v1. `cursor` is accepted as an opaque
 * base64url offset for clients that prefer it. Revisit if any list outgrows
 * offset economics.
 *
 * Requests WITHOUT limit/offset/cursor get the full unbounded list — the
 * frozen web client never sends them. Mobile always sends `limit`.
 */

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 50;

export interface ParsedPaging {
  /** null = no paging requested (web parity: return everything) */
  limit: number | null;
  offset: number;
}

function decodeCursorOffset(cursor?: string): number | null {
  if (!cursor) return null;
  try {
    const n = Number(Buffer.from(String(cursor), "base64url").toString("utf8"));
    return Number.isFinite(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

export function parsePaging(query: Record<string, any>): ParsedPaging {
  const rawLimit = query?.limit;
  const rawOffset = query?.offset;
  const rawCursor = query?.cursor;
  if (rawLimit === undefined && rawOffset === undefined && rawCursor === undefined) {
    return { limit: null, offset: 0 };
  }

  let limit = Number(rawLimit);
  if (!Number.isFinite(limit) || limit <= 0) limit = DEFAULT_LIMIT;
  limit = Math.min(Math.floor(limit), MAX_LIMIT);

  let offset = Number(rawOffset ?? decodeCursorOffset(rawCursor ?? undefined) ?? 0);
  if (!Number.isFinite(offset) || offset < 0) offset = 0;

  return { limit, offset: Math.floor(offset) };
}

export function encodeOffset(offset: number): string {
  return Buffer.from(String(offset), "utf8").toString("base64url");
}

/**
 * Slices a fetch of limit+1 rows (see `applyRange`) down to the page and
 * computes the next offset. When paging was not requested, passes rows through.
 */
export function pageEnvelope<T>(
  rows: T[],
  paging: ParsedPaging
): { data: T[]; next_offset: number | null; next_cursor: string | null } {
  if (paging.limit === null) {
    return { data: rows, next_offset: null, next_cursor: null };
  }
  const hasMore = rows.length > paging.limit;
  const data = hasMore ? rows.slice(0, paging.limit) : rows;
  const nextOffset = hasMore ? paging.offset + paging.limit : null;
  return {
    data,
    next_offset: nextOffset,
    next_cursor: nextOffset === null ? null : encodeOffset(nextOffset),
  };
}

/**
 * Applies supabase `.range()` fetching limit+1 rows so `pageEnvelope` can
 * detect `has_more` without a count query.
 */
export function applyRange<T extends { range: (from: number, to: number) => any }>(
  query: T,
  paging: ParsedPaging
): T {
  if (paging.limit === null) return query;
  return query.range(paging.offset, paging.offset + paging.limit) as T;
}

/** Response extras to spread after `data` so web responses stay byte-identical. */
export function pagingMeta(paging: ParsedPaging, page: { next_offset: number | null; next_cursor: string | null }) {
  if (paging.limit === null) return {};
  return { next_offset: page.next_offset, next_cursor: page.next_cursor };
}
