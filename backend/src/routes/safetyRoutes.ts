import { Router } from "express";
import {
  getMatrix,
  querySafetyStatus,
  getSourceHealth,
  ackAlert,
  simulateAlert,
} from "../controllers/safetyController.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateJwt, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/matrix", asyncHandler(getMatrix));
router.get("/query", asyncHandler(querySafetyStatus));
router.get("/sources/health", asyncHandler(getSourceHealth));
// "I'm Safe" must be attributable to a real account.
router.post("/alerts/:id/ack", authenticateJwt, asyncHandler(ackAlert));
// TEST alerts are admin-only.
router.post("/simulate-alert", authenticateJwt, requireAdmin, asyncHandler(simulateAlert));

export default router;
