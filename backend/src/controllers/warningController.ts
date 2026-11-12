import { Request, Response } from "express";
import {
  listAllWarnings,
  issueHostManualWarning,
} from "../services/warningService.js";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";
import { supabase } from "../config/supabase.js";

export const getWarnings = async (req: Request, res: Response): Promise<void> => {
  const { status } = req.query;
  const warnings = await listAllWarnings(status as string);
  res.status(200).json({ success: true, count: warnings.length, data: warnings });
};

export const issueWarning = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const hostId = req.user?.id || 1;
  const { farm_id, title, description, severity, epicenter_lat, epicenter_lng, impact_radius_km, duration_hours } = req.body;

  if (!title || epicenter_lat === undefined || epicenter_lng === undefined) {
    res.status(400).json({ success: false, error: "title, epicenter_lat, and epicenter_lng are required" });
    return;
  }

  const warning = await issueHostManualWarning(hostId, {
    farm_id: farm_id ? Number(farm_id) : undefined,
    title,
    description,
    severity: severity || "High",
    epicenter_lat: Number(epicenter_lat),
    epicenter_lng: Number(epicenter_lng),
    impact_radius_km: impact_radius_km ? Number(impact_radius_km) : 10.0,
    duration_hours: duration_hours ? Number(duration_hours) : 48,
  });

  res.status(201).json({
    success: true,
    message: "Manual hazard warning logged & broadcast dispatched.",
    data: warning,
  });
};

export const revokeWarningHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = mustUser(req);
  const param = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  // Guests can never own farms/warnings — reject before any DB lookup.
  if (user.user_type !== "admin" && user.user_type !== "host") {
    res.status(403).json({ success: false, error: "Forbidden: only the owning host or an admin may revoke this warning" });
    return;
  }

  // Hosts may only revoke warnings raised on their own farm.
  if (user.user_type === "host") {
    const { data: warningRow } = await supabase
      .from("warnings")
      .select("farms!inner(host_id)")
      .eq("id", Number(param))
      .maybeSingle();
    const hostId = (warningRow?.farms as { host_id?: number } | undefined)?.host_id;
    if (hostId !== undefined && hostId !== user.id) {
      res.status(403).json({ success: false, error: "Forbidden: you do not own this farm" });
      return;
    }
  }

  const warning = await import("../services/warningService.js").then((m) => m.revokeWarning(param));
  res.status(200).json({
    success: true,
    message: "Warning status updated to Revoked.",
    data: warning,
  });
};
