import { Router } from "express";
import {
  register,
  login,
  verifyEmail,
  resendVerification,
  me,
  updateMe,
  refreshSession,
  logout,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { authenticateJwt } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authRateLimiter, emailRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/register", authRateLimiter, asyncHandler(register));
router.post("/login", authRateLimiter, asyncHandler(login));
// Mobile session lifecycle: rotate on refresh, revoke on logout.
router.post("/refresh", authRateLimiter, asyncHandler(refreshSession));
router.post("/logout", authenticateJwt, asyncHandler(logout));
router.get("/verify-email", asyncHandler(verifyEmail));
router.post("/verify-email", asyncHandler(verifyEmail));
router.post("/resend-verification", emailRateLimiter, asyncHandler(resendVerification));
router.get("/me", authenticateJwt, asyncHandler(me));
router.patch("/me", authenticateJwt, asyncHandler(updateMe));
// Password reset: request is rate-limited by email+IP; consume is one-time.
router.post("/forgot-password", emailRateLimiter, asyncHandler(forgotPassword));
router.post("/reset-password", authRateLimiter, asyncHandler(resetPassword));

export default router;
