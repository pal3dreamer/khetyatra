import { apiPost } from "@/core/api";
import { authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";

/**
 * Login must succeed against BOTH backend generations.
 *
 * The refresh-token contract is newer than some deployments: the live
 * backend currently returns only `token`, and requiring `refresh_token`
 * there rejected a perfectly valid authentication (the app showed a
 * generic failure even though the server had issued a session). Once the
 * new backend is deployed, `refresh_token` reappears and rotation resumes.
 *
 * What must hold either way:
 *  - login stores the session (access token usable immediately)
 *  - without a refresh token, `refresh()` never calls the server and never
 *    clears the session as a side effect of a failed rotation
 *  - a response with no token at all is still an error
 */
jest.mock("@/core/api", () => ({
  api: jest.fn(),
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiUpload: jest.fn(),
  configureApi: jest.fn(),
}));

const user = { id: 3, email: "arjun@example.test", user_type: "guest" as const };

describe("login against a pre-refresh-contract deployment", () => {
  beforeEach(async () => {
    await useAuthStore.getState().clear();
    (apiPost as jest.Mock).mockReset();
  });

  it("accepts a response that carries only an access token", async () => {
    (apiPost as jest.Mock).mockResolvedValue({
      success: true,
      data: { token: "access-1", user },
    });

    const result = await authService.login("a@b.test", "password123");

    expect(result.token).toBe("access-1");
    const state = useAuthStore.getState();
    expect(state.accessToken).toBe("access-1");
    // No rotation available — stored empty so every falsy check reads it
    // as "signed in without refresh", not as a missing session.
    expect(state.refreshToken).toBe("");
    expect(state.user?.email).toBe("arjun@example.test");
  });

  it("stores the refresh token when the deployment provides one", async () => {
    (apiPost as jest.Mock).mockResolvedValue({
      success: true,
      data: { token: "access-1", refresh_token: "refresh-1", user },
    });

    await authService.login("a@b.test", "password123");

    expect(useAuthStore.getState().refreshToken).toBe("refresh-1");
  });

  it("never calls the server to rotate when no refresh token exists", async () => {
    (apiPost as jest.Mock).mockResolvedValue({
      success: true,
      data: { token: "access-1", user },
    });
    await authService.login("a@b.test", "password123");
    (apiPost as jest.Mock).mockClear();

    const fresh = await authService.refresh();

    expect(fresh).toBeNull();
    expect(apiPost).not.toHaveBeenCalled();
    // The session must survive a rotation that was never possible.
    expect(useAuthStore.getState().accessToken).toBe("access-1");
  });

  it("still rejects a response with no token at all", async () => {
    (apiPost as jest.Mock).mockResolvedValue({ success: true, data: { user } });

    await expect(authService.login("a@b.test", "password123")).rejects.toThrow(
      /did not return a session/
    );
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});
