import { Router } from "express";
import { createBooking, getBookings, createHold, rescheduleBooking } from "../controllers/bookingController.js";
import { authenticateJwt } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const router = Router();

router.get("/", authenticateJwt, asyncHandler(getBookings));
// Holds and bookings require an account (web forces login before these calls).
router.post("/hold", authenticateJwt, asyncHandler(createHold));
router.post("/:id/reschedule", authenticateJwt, asyncHandler(rescheduleBooking));
router.post("/", authenticateJwt, asyncHandler(createBooking));

export default router;
