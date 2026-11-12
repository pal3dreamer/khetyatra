import { Router } from "express";
import { uploadReport, getReports, getReportById, submitDecision } from "../controllers/reportController.js";
import { authenticateJwt, requireAdmin } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const router = Router();

router.get("/", asyncHandler(getReports));
router.get("/:id", asyncHandler(getReportById));
// Spec 05: only authenticated guests/owners may file Path B reports (no demo-user fallback).
router.post("/", authenticateJwt, asyncHandler(uploadReport));
// Moderation decisions are admin-only.
router.post("/:id/decision", authenticateJwt, requireAdmin, asyncHandler(submitDecision));

export default router;
