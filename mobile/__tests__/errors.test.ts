import { ApiError } from "@/core/api";
import { humanError } from "@/core/errors";

/**
 * The offline/mutation error contract (F9) and the error conventions of
 * doc 03 §4: transport problems speak the user's language, the server's own
 * specific message is kept as-is, everything else falls back to generic.
 */
describe("humanError", () => {
  const t = (key: string) => `<${key}>`;

  it("localizes offline/network failures", () => {
    expect(humanError(new ApiError("fetch failed", 0), t)).toBe("<errors.network>");
  });

  it("localizes timeouts", () => {
    expect(humanError(new ApiError("The request timed out. Check your connection and try again.", 0), t)).toBe(
      "<errors.timeout>"
    );
  });

  it("localizes auth and permission statuses", () => {
    expect(humanError(new ApiError("nope", 401), t)).toBe("<errors.unauthorized>");
    expect(humanError(new ApiError("nope", 403), t)).toBe("<errors.forbidden>");
    expect(humanError(new ApiError("nope", 404), t)).toBe("<errors.notFound>");
  });

  it("keeps the server's specific message verbatim", () => {
    expect(humanError(new ApiError("That email and password combination did not work.", 400), t)).toBe(
      "That email and password combination did not work."
    );
  });

  it("falls back to the caller's key for anything unrecognized", () => {
    expect(humanError(new Error("boom"), t)).toBe("<errors.unknown>");
    expect(humanError(undefined, t)).toBe("<errors.unknown>");
    expect(humanError(new Error("boom"), t, "host.capacitySaveFailed")).toBe(
      "<host.capacitySaveFailed>"
    );
  });
});
