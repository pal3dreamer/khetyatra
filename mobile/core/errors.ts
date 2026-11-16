import { ApiError } from "./api";

// Loosened on purpose: react-i18next's TFunction has overloaded key/options
// signatures and a polymorphic return type that don't unify with a single
// literal-shaped signature. Return `any` so any t() implementation fits;
// the function itself always returns the string it resolves.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TFn = (...args: any[]) => any;

/**
 * Turn a thrown error into a message a user can act on, in their language.
 *
 * Rules (docs/mobile/03 §4 — "errors: toast for transient/actionable"):
 *  - transport failures (status 0: offline, timeout, unconfigured base URL)
 *    always resolve to the localized network/timeout copy — this is what an
 *    offline mutation shows (F9: blocked with clear messaging, no queue)
 *  - 401/403/404 map to their localized copy instead of a raw server phrase
 *  - any other *server* message is shown verbatim: it is specific ("That
 *    email and password combination did not work") and the backend owns it
 *  - anything that is not an ApiError falls back to the caller's specific
 *    key (e.g. "Could not save the profile."), or errors.unknown
 */
export function humanError(err: unknown, t: TFn, fallbackKey = "errors.unknown"): string {
  if (err instanceof ApiError) {
    if (err.status === 0) {
      const message = err.message ?? "";
      return /timed out/i.test(message) ? t("errors.timeout") : t("errors.network");
    }
    if (err.status === 401) return t("errors.unauthorized");
    if (err.status === 403) return t("errors.forbidden");
    if (err.status === 404) return t("errors.notFound");
    if (err.message) return err.message;
  }
  return t(fallbackKey);
}
