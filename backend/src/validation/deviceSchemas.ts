import { z } from "zod";

/** Schemas for the new mobile-only endpoints (CS-G: validate() on new routes only). */

export const registerDeviceSchema = z.object({
  push_token: z.string().trim().min(1, "push_token is required").max(512),
  platform: z.enum(["ios", "android"]),
  app_version: z.string().trim().max(32).optional(),
});

export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;
