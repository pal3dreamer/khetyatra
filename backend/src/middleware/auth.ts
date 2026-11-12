import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ENV } from "../config/env.js";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    user_type: string;
  };
}

export const authenticateJwt = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ success: false, error: "Access token missing or invalid" });
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as {
      id: number;
      email: string;
      user_type: string;
    };
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ success: false, error: "Token expired or unauthorized" });
  }
};

export const optionalAuthJwt = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as {
      id: number;
      email: string;
      user_type: string;
    };
    req.user = decoded;
  } catch (error) {
    // Continue unauthenticated if token is expired or invalid
  }
  next();
};

export const requireHost = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || (req.user.user_type !== "host" && req.user.user_type !== "admin")) {
    res.status(403).json({ success: false, error: "Forbidden: Host permissions required" });
    return;
  }
  next();
};

/**
 * Role gate factory. Use behind authenticateJwt: 401 when unauthenticated,
 * 403 when the role isn't allowed. `requireAdmin` is the gate for money
 * movement and moderation decisions (see docs/mobile/01 CS-A).
 */
export const requireRole =
  (...roles: string[]) =>
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: "Access token missing or invalid" });
      return;
    }
    if (!roles.includes(req.user.user_type)) {
      res.status(403).json({ success: false, error: "Forbidden: insufficient permissions" });
      return;
    }
    next();
  };

export const requireAdmin = requireRole("admin");

/**
 * Returns the authenticated user or throws a 401 that the global error handler
 * maps to `{ success: false }`. Use in controllers mounted behind
 * authenticateJwt so no `req.user?.id || <demo-id>` fallbacks can creep back in.
 */
export function mustUser(req: AuthenticatedRequest): { id: number; email: string; user_type: string } {
  if (!req.user) {
    const err: any = new Error("Access token missing or invalid");
    err.status = 401;
    throw err;
  }
  return req.user;
}
