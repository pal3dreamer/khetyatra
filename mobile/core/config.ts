import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Runtime configuration.
 *
 * `EXPO_PUBLIC_API_URL` is baked into the bundle at build time. When it is not
 * set we fall back to the host machine's address so the app still boots in
 * development:
 *   - Android emulator → 10.0.2.2 is the host loopback
 *   - iOS simulator    → localhost works
 *   - physical device  → the LAN address must be provided (see .env.example)
 */
const envApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

const DEV_FALLBACK: Record<string, string> = {
  android: "http://10.0.2.2:5000/api",
  ios: "http://localhost:5000/api",
  web: "http://localhost:5000/api",
};

const resolveBaseUrl = (): string => {
  if (envApiUrl) return envApiUrl.replace(/\/+$/, "");
  if (!__DEV__) {
    // A production build without a URL would fail every request with a
    // confusing error. Return empty here and let the API client raise a clear
    // message at request time — throwing at import time would take the whole
    // app down (and break static export).
    return "";
  }
  return DEV_FALLBACK[Platform.OS] ?? DEV_FALLBACK.web;
};

/**
 * The backend base URL. Empty in a production build that forgot
 * `EXPO_PUBLIC_API_URL` — `core/api.ts` raises a descriptive error then.
 */
export const API_BASE_URL = resolveBaseUrl();

export const isApiConfigured = API_BASE_URL.length > 0;

/** Default request timeout (ms). Mobile networks stall; never hang a screen. */
export const API_TIMEOUT_MS = 20_000;

/** Push token → device registration (CS-C). */
export const DEVICE_PLATFORM = Platform.OS === "ios" ? "ios" : "android";
