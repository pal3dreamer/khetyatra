import { ApiError, api, configureApi } from "../core/api";

/**
 * The API client is the app's contract with the backend. These tests pin the
 * behaviour that is easy to break and expensive to get wrong:
 *  - the `{ success, data }` envelope is unwrapped
 *  - a 401 triggers exactly ONE refresh, even with parallel requests
 *  - a second 401 surfaces as an error
 *  - a transport failure becomes a readable ApiError, never a raw TypeError
 */

const jsonResponse = (body: unknown, status = 200): Response =>
  ({
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response);

describe("api client", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    (global as any).fetch = fetchMock;
    configureApi({ getAccessToken: () => "token-123", refreshSession: null });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("unwraps the success envelope", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { id: 1 } }));
    const res = await api<{ id: number }>("/farms");
    expect(res.data).toEqual({ id: 1 });
    expect(res.success).toBe(true);
  });

  it("sends the bearer token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: [] }));
    await api("/farms");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer token-123");
  });

  it("omits the bearer token for anonymous requests", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: {} }));
    await api("/auth/login", { method: "POST", body: {}, anonymous: true });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("turns an error envelope into an ApiError with the status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, error: "Nope" }, 400));
    await expect(api("/farms")).rejects.toBeInstanceOf(ApiError);
    await expect(api("/farms")).rejects.toMatchObject({ message: "Nope", status: 400 });
  });

  it("turns a network failure into a readable ApiError", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const error = await api("/farms").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.isNetworkError).toBe(true);
  });

  it("refreshes once and replays the request after a 401", async () => {
    const refresh = jest.fn(async () => "fresh-token");
    configureApi({ getAccessToken: () => "stale-token", refreshSession: refresh });

    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: false, error: "expired" }, 401))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { ok: true } }));

    const res = await api<{ ok: boolean }>("/farms");
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(res.data).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shares ONE refresh across parallel 401s (single-flight)", async () => {
    let resolveRefresh: (v: string) => void = () => {};
    const refresh = jest.fn(
      () => new Promise<string>((resolve) => {
        resolveRefresh = resolve;
      })
    );
    configureApi({ getAccessToken: () => "stale-token", refreshSession: refresh });

    fetchMock.mockImplementation(async () => jsonResponse({ success: false, error: "expired" }, 401));

    const pending = Promise.all([
      api("/farms").catch(() => null),
      api("/bookings").catch(() => null),
      api("/warnings").catch(() => null),
    ]);

    // Let the three 401s land, then release the single refresh.
    await new Promise((r) => setTimeout(r, 10));
    resolveRefresh("fresh-token");
    await pending;

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("surfaces the 401 when the refresh fails", async () => {
    configureApi({
      getAccessToken: () => "stale-token",
      refreshSession: async () => null,
    });
    fetchMock.mockResolvedValue(jsonResponse({ success: false, error: "expired" }, 401));

    const error = await api("/farms").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.isUnauthorized).toBe(true);
  });

  it("marks 403 as forbidden", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, error: "Forbidden" }, 403));
    const error = await api("/escrow").catch((e) => e);
    expect(error.isForbidden).toBe(true);
  });
});
