import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";

/**
 * zod validation middleware (CS-G). Deliberately applied to **new** endpoints
 * only — existing controllers keep their hand-rolled checks so v1 stays a
 * pure-additive change (D7: web behavior untouched).
 *
 * On success, parsed data replaces `req.body` (POST/PATCH) or is stashed on
 * `req.query` extras via `res.locals.query` for GET handlers.
 */
export const validate =
  (schema: ZodType, source: "body" | "query" = "body") =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(source === "body" ? req.body : req.query);
    if (!result.success) {
      const first = result.error.issues[0];
      const where = source === "body" ? "body" : "query";
      res.status(400).json({
        success: false,
        error: `Invalid ${where}: ${first.path.join(".") || "value"} — ${first.message}`,
      });
      return;
    }
    if (source === "body") {
      req.body = result.data;
    } else {
      res.locals.query = result.data;
    }
    next();
  };
