import { Router } from "express";
import { Response } from "express";
import { authenticateJwt, requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";
import { backgroundScheduler } from "../services/backgroundJobs.js";

const router = Router();

/**
 * GET /jobs/status — scheduler liveness for the admin source-health screen
 * (CS-G / D11: production runs `docker compose up`, so jobs live in this
 * process; this endpoint proves they're actually ticking).
 */
router.get(
  "/status",
  authenticateJwt,
  requireAdmin,
  (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({ success: true, data: backgroundScheduler.status() });
  }
);

export default router;
