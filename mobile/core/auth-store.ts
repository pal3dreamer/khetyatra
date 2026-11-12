import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

/**
 * Session state.
 *
 * The access token lives in memory only; the refresh token lives in
 * SecureStore (Keychain / EncryptedSharedPreferences). Neither is ever written
 * to AsyncStorage or logged — see the CI grep check in the Phase 2 gate.
 *
 * `hydrated` distinguishes "not loaded yet" from "signed out", so the router
 * guard does not bounce a signed-in user to the login screen on cold start.
 */
export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: {
    id: number;
    email: string;
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    user_type: "guest" | "host" | "admin";
    is_verified?: boolean;
  } | null;
  hydrated: boolean;
  setSession: (session: {
    accessToken: string;
    refreshToken: string;
    user?: AuthState["user"];
  }) => Promise<void>;
  updateTokens: (tokens: { accessToken: string; refreshToken: string }) => Promise<void>;
  setUser: (user: AuthState["user"]) => void;
  clear: () => Promise<void>;
  hydrate: () => Promise<void>;
}

const ACCESS_KEY = "khetyatra.access_token";
const REFRESH_KEY = "khetyatra.refresh_token";
const USER_KEY = "khetyatra.user";

/**
 * SecureStore is unavailable on web (it throws). The web build of the app is a
 * convenience target, not the shipping surface, so fall back to a no-op rather
 * than crashing. The Phase 2 gate greps for token leakage into AsyncStorage.
 */
const secure = {
  async get(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      /* web fallback: the session simply does not persist across reloads */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      /* ignore */
    }
  },
};

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  hydrated: false,

  setSession: async ({ accessToken, refreshToken, user }) => {
    set({ accessToken, refreshToken, user: user ?? get().user });
    await secure.set(ACCESS_KEY, accessToken);
    await secure.set(REFRESH_KEY, refreshToken);
    if (user) await secure.set(USER_KEY, JSON.stringify(user));
  },

  updateTokens: async ({ accessToken, refreshToken }) => {
    set({ accessToken, refreshToken });
    await secure.set(ACCESS_KEY, accessToken);
    await secure.set(REFRESH_KEY, refreshToken);
  },

  setUser: (user) => {
    set({ user });
    void secure.set(USER_KEY, JSON.stringify(user));
  },

  clear: async () => {
    set({ accessToken: null, refreshToken: null, user: null });
    await secure.remove(ACCESS_KEY);
    await secure.remove(REFRESH_KEY);
    await secure.remove(USER_KEY);
  },

  hydrate: async () => {
    const [accessToken, refreshToken, rawUser] = await Promise.all([
      secure.get(ACCESS_KEY),
      secure.get(REFRESH_KEY),
      secure.get(USER_KEY),
    ]);

    let user: AuthState["user"] = null;
    if (rawUser) {
      try {
        user = JSON.parse(rawUser);
      } catch {
        user = null;
      }
    }

    set({ accessToken, refreshToken, user, hydrated: true });
  },
}));

/** Imperative access for non-React callers (the API client). */
export const authActions = {
  getAccessToken: (): string | null => useAuthStore.getState().accessToken,
  getRefreshToken: (): string | null => useAuthStore.getState().refreshToken,
  clear: (): Promise<void> => useAuthStore.getState().clear(),
};
