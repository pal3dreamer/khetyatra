import { Router } from "express";
import { registerDevice, unregisterDevice } from "../controllers/deviceController.js";
import { authenticateJwt } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { registerDeviceSchema } from "../validation/deviceSchemas.js";

const router = Router();

// Push token registration (CS-C). Both routes require a JWT; the DELETE scopes
// to the caller's own devices, so there is no cross-user token tampering.
// POST body is schema-validated (CS-G: validate() on new endpoints only).
router.post("/", authenticateJwt, validate(registerDeviceSchema), asyncHandler(registerDevice));
router.delete("/:push_token", authenticateJwt, asyncHandler(unregisterDevice));

export default router;
