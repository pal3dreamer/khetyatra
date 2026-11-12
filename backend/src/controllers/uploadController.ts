import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";
import { storeIncidentPhoto } from "../services/uploadService.js";

const MAX_BYTES = 10 * 1024 * 1024; // matches web validation (≤ 10 MB)
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Memory storage: bytes stay in-process (no temp files to leak) and are stored
 * verbatim so EXIF credibility signals survive (spec 05 — no re-encode).
 */
const multerPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(Object.assign(new Error("Only image/jpeg, image/png, or image/webp are accepted"), { status: 415 }) as any);
      return;
    }
    cb(null, true);
  },
}).single("photo");

/**
 * Wraps multer so its native errors map onto the {success, error} envelope:
 * oversize → 413, wrong field/limits → 400, everything else → next(err).
 */
export const uploadPhoto = (req: Request, res: Response, next: NextFunction): void => {
  multerPhoto(req, res, (err: any) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ success: false, error: "Photo exceeds the 10 MB limit" });
      return;
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      res.status(400).json({ success: false, error: "Unexpected file field: use 'photo'" });
      return;
    }
    const status = err.status || 400;
    res.status(status).json({ success: false, error: err.message || "Upload failed" });
  });
};

/** POST /uploads/photos — multipart field `photo`, JWT required (CS-F). */
export const uploadIncidentPhoto = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;

  if (!req.file) {
    res.status(400).json({ success: false, error: "Missing multipart file field 'photo'" });
    return;
  }

  const { stored } = await storeIncidentPhoto(req.file.buffer, userId);
  res.status(201).json({ success: true, data: stored });
};
