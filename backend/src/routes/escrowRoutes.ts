import { Router } from "express";
import {
  getEscrows,
  releasePayout,
  triggerEmergencyRefund,
} from "../controllers/escrowController.js";
import { authenticateJwt, requireAdmin } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const router = Router();

// Scoped by role in the controller: admin → all, host → own farms, guest → own bookings.
router.get("/", authenticateJwt, asyncHandler(getEscrows));
// Money movement is admin-only (docs/mobile/01 CS-A).
router.post("/:paymentId/release", authenticateJwt, requireAdmin, asyncHandler(releasePayout));
router.post("/:paymentId/refund", authenticateJwt, requireAdmin, asyncHandler(triggerEmergencyRefund));

export default router;
