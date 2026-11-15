import { ApiError } from "./api";

type TFn = (key: string, options?: Record<string, unknown>) => string;

/**
 * Turn a thrown error into a message a user can act on, in their language.
 *
 * Rules (docs/mobile/03 §4 — "errors: toast for transient/actionable"):
 *  - transport failures (status 0: offline, timeout, unconfigured base URL)
 *    always resolve to the localized network/timeout copy — this is what an
 *    offline mutation shows (F9: blocked with clear messaging, no queue)
 *  - auth/permission statuses map to their localized copy
 *  - a *server* message is shown verbatim: it is specific ("That email and
 *    password combination did work") and the backend owns its wording
 *  - anything unrecognized falls back to the localized generic message
 */
export function humanError(err: unknown, t: TFn): string {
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
  return t("errors.unknown");
}
