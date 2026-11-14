import * as Linking from "expo-linking";

/**
 * Deep link parsing (D6/D8).
 *
 * Scheme: `khetyatra://` plus universal/app links on `https://khetyatra.app/**`.
 * The parser accepts BOTH the numeric id and the human code for warnings and
 * bookings — push notifications carry the id, web links carry the code
 * (docs/mobile/01 §10.1 amendment 6).
 */

export type DeepLinkTarget =
  | { type: "warning"; idOrCode: string }
  | { type: "booking"; idOrCode: string }
  | { type: "auth-verify"; token: string }
  | { type: "auth-reset"; token: string }
  | { type: "farm"; slug: string }
  | { type: "unknown"; path: string };

const SCHEME = "khetyatra://";
const WEB_HOST = "khetyatra.app";

/** Strip the scheme/host and the query string so both
 *  `khetyatra://alerts/warnings/12` and
 *  `https://khetyatra.app/alerts/warnings/12` produce the same path. */
export function toPath(url: string): string {
  if (!url) return "";
  let path = url;
  if (path.startsWith(SCHEME)) {
    path = path.slice(SCHEME.length);
  } else {
    try {
      const parsed = new URL(path);
      if (parsed.host === WEB_HOST || parsed.host === `www.${WEB_HOST}`) {
        path = parsed.pathname;
      }
    } catch {
      /* not a URL — treat the whole string as a path */
    }
  }
  // Drop the query string and fragment — they are parsed separately.
  const cut = path.search(/[?#]/);
  if (cut >= 0) path = path.slice(0, cut);
  return path.replace(/^\/+/, "").replace(/\/+$/, "");
}

/** Read a query parameter from a deep link URL. */
function queryParam(url: string, key: string): string | null {
  const index = url.indexOf("?");
  if (index < 0) return null;
  const params = new URLSearchParams(url.slice(index + 1).split("#")[0]);
  return params.get(key);
}

export function parseDeepLink(url: string): DeepLinkTarget {
  const path = toPath(url);
  if (!path) return { type: "unknown", path };

  const segments = path.split("/").filter(Boolean);
  const [first, second, third] = segments;

  if (first === "alerts" && second === "warnings" && third) {
    return { type: "warning", idOrCode: decodeURIComponent(third) };
  }
  if (first === "booking" && second) {
    return { type: "booking", idOrCode: decodeURIComponent(second) };
  }
  if (first === "auth" && second === "verify") {
    // The email link carries the token in the query: khetyatra://auth/verify?token=…
    const token = queryParam(url, "token") ?? (third ? decodeURIComponent(third) : "");
    if (!token) return { type: "unknown", path };
    return { type: "auth-verify", token };
  }
  if (first === "auth" && second === "reset") {
    const token = queryParam(url, "token") ?? (third ? decodeURIComponent(third) : "");
    if (!token) return { type: "unknown", path };
    return { type: "auth-reset", token };
  }
  if (first === "farm" && second) {
    return { type: "farm", slug: decodeURIComponent(second) };
  }
  return { type: "unknown", path };
}

/** Build the route the app should navigate to for a parsed target. */
export function routeForTarget(target: DeepLinkTarget): string | null {
  switch (target.type) {
    case "warning":
      return `/alerts/warning/${encodeURIComponent(target.idOrCode)}`;
    case "booking":
      return `/trips/${encodeURIComponent(target.idOrCode)}`;
    case "auth-verify":
      return `/auth/verify?token=${encodeURIComponent(target.token)}`;
    case "auth-reset":
      return `/auth/reset-password?token=${encodeURIComponent(target.token)}`;
    case "farm":
      return `/farm/${encodeURIComponent(target.slug)}`;
    default:
      return null;
  }
}

/** Resolve any incoming URL to an in-app route (null when it is not ours). */
export function resolveDeepLink(url: string): string | null {
  return routeForTarget(parseDeepLink(url));
}

/** True when a URL belongs to this app (our scheme or our universal host). */
export function isAppLink(url: string): boolean {
  if (!url) return false;
  if (url.startsWith(SCHEME)) return true;
  try {
    const parsed = new URL(url);
    return parsed.host === WEB_HOST || parsed.host === `www.${WEB_HOST}`;
  } catch {
    return false;
  }
}

/**
 * Resolve an incoming URL for navigation.
 *
 * Our own links that parse to nothing land on the Alerts tab (F6.3) rather
 * than being silently dropped; foreign URLs are ignored entirely.
 */
export function resolveIncomingLink(url: string): string | null {
  return resolveDeepLink(url) ?? (isAppLink(url) ? "/alerts" : null);
}

/** The URL that launched the app on a cold start, or null. */
export async function getInitialLink(): Promise<string | null> {
  try {
    return await Linking.getInitialURL();
  } catch {
    return null;
  }
}

/** Subscribe to incoming links. Returns an unsubscribe function. */
export function listenToDeepLinks(handler: (route: string) => void): () => void {
  const subscription = Linking.addEventListener("url", ({ url }) => {
    const route = resolveIncomingLink(url);
    if (route) handler(route);
  });
  return () => subscription.remove();
}
