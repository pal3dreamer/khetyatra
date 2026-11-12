import { Router } from "express";
import { uploadPhoto, uploadIncidentPhoto } from "../controllers/uploadController.js";
import { authenticateJwt } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// Incident photo intake for the mobile report flow (CS-F / spec 05).
// JWT first so anonymous multipart bodies never reach multer's memory buffer.
router.post(
  "/photos",
  authenticateJwt,
  authRateLimiter,
  uploadPhoto,
  asyncHandler(uploadIncidentPhoto)
);

export default router;
