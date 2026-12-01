import { ApiError, api, apiGet, apiPost, configureApi, type ApiEnvelope } from "./api";
import { authActions, useAuthStore } from "./auth-store";
import type { SessionUser } from "@khetyatra/shared";

/**
 * Auth endpoints (docs/mobile/01 CS-B).
 *
 * The backend is the only authority on the session; this module owns the
 * choreography of login → refresh → logout and keeps the store in sync.
 */

export interface LoginResult {
  token: string;
  /** Absent on deployments that predate the refresh contract (see login()). */
  refresh_token?: string;
  user?: SessionUser;
}

export interface RegisterPayload {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  user_type?: "guest" | "host";
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResult> {
    const res = await apiPost<LoginResult>("/auth/login", { email, password }, { anonymous: true });
    const data = res.data;
    if (!data?.token) {
      throw new Error("The server did not return a session. Please try again.");
    }
    // Tolerate a deployment that predates the refresh contract: it returns
    // only `token`. The session still works for the access token's lifetime
    // (7 days) and rotation resumes automatically once the backend that
    // issues `refresh_token` is deployed — requiring it here would reject a
    // perfectly valid login.
    await useAuthStore.getState().setSession({
      accessToken: data.token,
      refreshToken: data.refresh_token ?? "",
      user: (data.user as SessionUser) ?? null,
    });
    return data;
  },

  async register(payload: RegisterPayload): Promise<void> {
    // Registration is tokenless by design (doc 01 §10.1 amendment 2): the
    // account must be verified before it can hold a session.
    await apiPost("/auth/register", payload, { anonymous: true });
  },

  async verifyEmail(token: string): Promise<void> {
    await apiGet("/auth/verify-email", { query: { token }, anonymous: true });
  },

  async resendVerification(email: string): Promise<"requested" | "alreadyVerified" | "unavailable" | "noAccount" | "rateLimited"> {
    try {
      const { data } = await apiPost<{ alreadyVerified?: boolean; simulated?: boolean }>(
        "/auth/resend-verification",
        { email },
        { anonymous: true },
      );
      if (data?.alreadyVerified) return "alreadyVerified";
      return data?.simulated ? "unavailable" : "requested";
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 429) return "rateLimited";
        if (error.status === 400 && /^No account found with this email address\.?$/i.test(error.message.trim())) return "noAccount";
      }
      throw error;
    }
  },

  /**
   * Rotate the session. Returns the new access token, or null when the
   * refresh token is no longer valid (the user must sign in again).
   */
  async refresh(): Promise<string | null> {
    const refreshToken = authActions.getRefreshToken();
    if (!refreshToken) return null;
    try {
      const res = await apiPost<LoginResult>(
        "/auth/refresh",
        { refresh_token: refreshToken },
        { anonymous: true }
      );
      const data = res.data;
      if (!data?.token || !data?.refresh_token) return null;
      await useAuthStore.getState().updateTokens({
        accessToken: data.token,
        refreshToken: data.refresh_token,
      });
      if (data.user) useAuthStore.getState().setUser(data.user as SessionUser);
      return data.token;
    } catch {
      await authActions.clear();
      return null;
    }
  },

  async logout(): Promise<void> {
    const refreshToken = authActions.getRefreshToken();
    try {
      if (refreshToken) {
        await apiPost("/auth/logout", { refresh_token: refreshToken });
      }
    } catch {
      // Logging out locally must always succeed, even if the server is down.
    } finally {
      await authActions.clear();
    }
  },

  /** Sign out everywhere — revokes every refresh session the account holds. */
  async logoutAll(): Promise<void> {
    const refreshToken = authActions.getRefreshToken();
    try {
      await apiPost("/auth/logout", { refresh_token: refreshToken ?? "", all: true });
    } catch {
      // Same contract as logout: the local session is discarded regardless.
    } finally {
      await authActions.clear();
    }
  },

  async me(): Promise<SessionUser> {
    const res = await apiGet<SessionUser>("/auth/me");
    const user = res.data;
    if (user) useAuthStore.getState().setUser(user);
    return user as SessionUser;
  },

  async updateProfile(patch: {
    first_name?: string;
    last_name?: string;
    phone_number?: string;
  }): Promise<SessionUser> {
    const res = await api<SessionUser>("/auth/me", { method: "PATCH", body: patch });
    const user = res.data;
    if (user) useAuthStore.getState().setUser(user);
    return user as SessionUser;
  },

  async forgotPassword(email: string): Promise<void> {
    await apiPost("/auth/forgot-password", { email }, { anonymous: true });
  },

  async resetPassword(token: string, password: string): Promise<void> {
    await apiPost("/auth/reset-password", { token, password }, { anonymous: true });
  },
};

/** Called once at startup so the API client can read and rotate the session. */
export function wireApiToAuth(): void {
  configureApi({
    getAccessToken: () => authActions.getAccessToken(),
    refreshSession: () => authService.refresh(),
  });
}

export type { ApiEnvelope };
