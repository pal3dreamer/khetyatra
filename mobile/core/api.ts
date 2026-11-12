import { API_BASE_URL, API_TIMEOUT_MS } from "./config";

/**
 * The backend's response envelope: `{ success, data | error }`.
 * Every list endpoint also spreads `next_offset` / `next_cursor`.
 */
export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
  count?: number;
  next_offset?: number | null;
  next_cursor?: string | null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly body?: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  /** 401 — the session is gone; the caller should sign the user out. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  /** Skip the Authorization header (public endpoints). */
  anonymous?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

type TokenProvider = () => string | null;
type RefreshHandler = () => Promise<string | null>;

let getAccessToken: TokenProvider = () => null;
let refreshSession: RefreshHandler | null = null;

/**
 * Wire the API client to the auth store. Called once at startup (and again
 * whenever the session changes) — keeps this module free of a React/store
 * dependency so it stays trivially testable.
 */
export function configureApi(options: {
  getAccessToken: TokenProvider;
  refreshSession?: RefreshHandler | null;
}): void {
  getAccessToken = options.getAccessToken;
  refreshSession = options.refreshSession ?? null;
}

const buildUrl = (path: string, query?: RequestOptions["query"]): string => {
  if (!API_BASE_URL) {
    throw new ApiError(
      "The app is not configured to reach a backend. Set EXPO_PUBLIC_API_URL and rebuild.",
      0
    );
  }
  const base = path.startsWith("http") ? path : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return base;
  const params = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  if (params.length === 0) return base;
  return `${base}${base.includes("?") ? "&" : "?"}${params.join("&")}`;
};

const withTimeout = (signal: AbortSignal | undefined, timeoutMs: number) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  return {
    signal: controller.signal,
    done: () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
};

/**
 * A single in-flight refresh shared by every 401 that arrives at once.
 *
 * Without this, a screen that fires four parallel queries would rotate the
 * refresh token four times — three of which would be rejected as a replay
 * (the backend's rotation is strictly one-time-use).
 */
let refreshInFlight: Promise<string | null> | null = null;

const runRefresh = async (): Promise<string | null> => {
  if (!refreshSession) return null;
  if (!refreshInFlight) {
    refreshInFlight = refreshSession()
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
};

interface RawResponse {
  status: number;
  body: any;
}

/** Perform the request, translating transport failures into ApiError. */
const rawRequest = async (path: string, options: RequestOptions): Promise<RawResponse> => {
  const { signal, done } = withTimeout(options.signal, options.timeoutMs ?? API_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    };
    if (!options.anonymous) {
      const token = getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    });

    const text = await response.text();
    let body: any = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    return { status: response.status, body };
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new ApiError("The request timed out. Check your connection and try again.", 0);
    }
    throw new ApiError(
      err?.message ?? "Could not reach the server. Check your connection and try again.",
      0
    );
  } finally {
    done();
  }
};

/**
 * The one function every screen uses to talk to the backend.
 *
 * - Unwraps the `{ success, data }` envelope.
 * - On 401 it refreshes the session **once** and replays the request.
 * - A second 401 is surfaced as-is (the session really is gone).
 */
export async function api<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const { status, body } = await rawRequest(path, options);
  const envelope = (body ?? {}) as ApiEnvelope<T>;

  if (options.anonymous) {
    if (envelope.success === false || envelope.error) {
      throw new ApiError(envelope.error ?? "Request failed", status, body);
    }
    return envelope;
  }

  // A 401 means the access token expired: rotate the session once and replay.
  if (status === 401) {
    const freshToken = await runRefresh();
    if (freshToken) {
      const retry = await rawRequest(path, options);
      const retryEnvelope = (retry.body ?? {}) as ApiEnvelope<T>;
      if (retryEnvelope.success === false || retryEnvelope.error) {
        throw new ApiError(retryEnvelope.error ?? "Request failed", retry.status, retry.body);
      }
      return retryEnvelope;
    }
  }

  if (envelope.success === false || (envelope.error && !envelope.success)) {
    throw new ApiError(envelope.error ?? "Request failed", status, body);
  }

  return envelope;
}

/** Convenience wrappers. */
export const apiGet = <T,>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
  api<T>(path, { ...options, method: "GET" });

export const apiPost = <T,>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
  api<T>(path, { ...options, method: "POST", body });

export const apiPatch = <T,>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
  api<T>(path, { ...options, method: "PATCH", body });

export const apiDelete = <T,>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
  api<T>(path, { ...options, method: "DELETE" });

/** Multipart upload (CS-F) — the only call that must not set a JSON content type. */
export async function apiUpload<T = unknown>(
  path: string,
  form: FormData,
  options: Omit<RequestOptions, "method" | "body" | "headers"> = {}
): Promise<ApiEnvelope<T>> {
  const { signal, done } = withTimeout(options.signal, options.timeoutMs ?? API_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (!options.anonymous) {
      const token = getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const response = await fetch(buildUrl(path, options.query), {
      method: "POST",
      headers,
      body: form,
      signal,
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : {};
    if (body?.success === false) {
      throw new ApiError(body.error ?? "Upload failed", response.status, body);
    }
    return body as ApiEnvelope<T>;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    if (err?.name === "AbortError") throw new ApiError("The upload timed out.", 0);
    throw new ApiError(err?.message ?? "Upload failed.", 0);
  } finally {
    done();
  }
}
