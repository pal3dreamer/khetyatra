import { Response } from "express";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";
import { supabase, isLiveSupabaseConfigured } from "../config/supabase.js";
import type { RegisterDeviceInput } from "../validation/deviceSchemas.js";

/**
 * POST /devices — register (or refresh) a push token for the calling user.
 * Body validated by registerDeviceSchema (validate middleware, CS-G).
 * Upsert keyed on (user_id, push_token): re-registering after app reinstall or
 * a new device just updates platform / app_version / last_seen_at.
 */
export const registerDevice = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;
  const { push_token, platform, app_version } = req.body as RegisterDeviceInput;

  const row = {
    user_id: userId,
    push_token,
    platform,
    app_version: app_version ?? null,
    last_seen_at: new Date().toISOString(),
  };

  if (!isLiveSupabaseConfigured()) {
    // Mock DB mode: accept and acknowledge (writes are not persisted anyway).
    res.status(200).json({ success: true, data: { ok: true } });
    return;
  }

  const { error } = await supabase
    .from("user_devices")
    .upsert(row, { onConflict: "user_id,push_token" });
  if (error) throw new Error(error.message);

  res.status(200).json({ success: true, data: { ok: true } });
};

/**
 * DELETE /devices/:push_token — unregister a token (logout / token rotation).
 * Ownership is enforced by scoping the delete to the caller's user_id: deleting
 * someone else's token is a silent no-op, never an error leak.
 */
export const unregisterDevice = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;
  const pushToken = Array.isArray(req.params.push_token)
    ? req.params.push_token[0]
    : req.params.push_token;

  if (!pushToken || pushToken.trim().length === 0) {
    res.status(400).json({ success: false, error: "push_token is required" });
    return;
  }

  if (!isLiveSupabaseConfigured()) {
    res.status(200).json({ success: true, data: { ok: true } });
    return;
  }

  const { error } = await supabase
    .from("user_devices")
    .delete()
    .eq("user_id", userId)
    .eq("push_token", pushToken.trim());
  if (error) throw new Error(error.message);

  res.status(200).json({ success: true, data: { ok: true } });
};
