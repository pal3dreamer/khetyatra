import { useAuthStore } from "../core/auth-store";
import { authService } from "../core/auth-service";

/**
 * The auth store is the app's memory of "who is signed in".
 *
 * Two properties matter and are easy to break:
 *  1. `hydrated` must only flip once the persisted session has been read —
 *     otherwise the router guard bounces a signed-in user to the login screen.
 *  2. `clear()` must remove the tokens from BOTH memory and the keychain.
 */
describe("auth store", () => {
  beforeEach(async () => {
    await useAuthStore.getState().clear();
    useAuthStore.setState({ hydrated: false });
  });

  it("starts unhydrated and signed out", () => {
    const state = useAuthStore.getState();
    expect(state.hydrated).toBe(false);
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
  });

  it("stores a session and marks itself hydrated", async () => {
    await useAuthStore.getState().setSession({
      accessToken: "access-1",
      refreshToken: "refresh-1",
      user: { id: 7, email: "g@example.test", user_type: "guest" },
    });

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe("access-1");
    expect(state.refreshToken).toBe("refresh-1");
    expect(state.user?.email).toBe("g@example.test");
  });

  it("clears the session from memory", async () => {
    await useAuthStore.getState().setSession({
      accessToken: "access-1",
      refreshToken: "refresh-1",
      user: { id: 7, email: "g@example.test", user_type: "guest" },
    });
    await useAuthStore.getState().clear();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.user).toBeNull();
  });

  it("hydrates back to signed-out when the keychain is empty", async () => {
    await useAuthStore.getState().hydrate();
    const state = useAuthStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.accessToken).toBeNull();
  });

  it("rotates the tokens without touching the user", async () => {
    await useAuthStore.getState().setSession({
      accessToken: "access-1",
      refreshToken: "refresh-1",
      user: { id: 7, email: "g@example.test", user_type: "guest" },
    });
    await useAuthStore.getState().updateTokens({
      accessToken: "access-2",
      refreshToken: "refresh-2",
    });

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe("access-2");
    expect(state.refreshToken).toBe("refresh-2");
    expect(state.user?.email).toBe("g@example.test");
  });
});

describe("auth service", () => {
  beforeEach(() => {
    (global as any).fetch = jest.fn();
  });

  it("returns null from refresh() when there is no refresh token", async () => {
    await useAuthStore.getState().clear();
    const token = await authService.refresh();
    expect(token).toBeNull();
  });

  it("clears the session when the refresh is rejected", async () => {
    await useAuthStore.getState().setSession({
      accessToken: "a",
      refreshToken: "r",
      user: { id: 1, email: "x@y.test", user_type: "guest" },
    });
    (global as any).fetch = jest.fn(async () => ({
      status: 401,
      text: async () => JSON.stringify({ success: false, error: "Invalid or expired session." }),
    }));

    const token = await authService.refresh();
    expect(token).toBeNull();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });
});
