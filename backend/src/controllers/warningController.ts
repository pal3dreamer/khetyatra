import { Request, Response } from "express";
import {
  listAllWarnings,
  issueHostManualWarning,
  revokeWarning,
} from "../services/warningService.js";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";
import { supabase, isLiveSupabaseConfigured } from "../config/supabase.js";
import { parsePaging, pageEnvelope, pagingMeta } from "../services/pagination.js";

export const getWarnings = async (req: Request, res: Response): Promise<void> => {
  const { status, severity } = req.query;
  const paging = parsePaging(req.query as Record<string, any>);
  const rows = await listAllWarnings(status as string, {
    limit: paging.limit,
    offset: paging.offset,
    severity: severity as string,
  });
  const page = pageEnvelope(rows, paging);
  res.status(200).json({
    success: true,
    count: page.data.length,
    data: page.data,
    ...pagingMeta(paging, page),
  });
};

export const issueWarning = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const hostId = mustUser(req).id;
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

  // Fetch the warning: only admins or the warning's owning host may revoke.
  const { data: warning, error } = await supabase
    .from("warnings")
    .select("id, warning_code, host_id, farm_id, farms(host_id)")
    .or(`id.eq.${param},warning_code.eq.${param}`)
    .maybeSingle();

  if (error && isLiveSupabaseConfigured()) throw new Error(error.message);

  if (!warning) {
    res.status(404).json({ success: false, error: "Warning not found" });
    return;
  }

  const farmsRel: any = (warning as any).farms;
  const farmHostId = Array.isArray(farmsRel) ? farmsRel[0]?.host_id : farmsRel?.host_id;
  const ownerHostId = warning.host_id ?? farmHostId;
  const isAdmin = user.user_type === "admin";
  if (!isAdmin && ownerHostId !== user.id) {
    res.status(403).json({ success: false, error: "Forbidden: only the owning host or an admin may revoke this warning" });
    return;
  }

  const revoked = await revokeWarning(param);
  res.status(200).json({
    success: true,
    message: "Warning status updated to Revoked.",
    data: revoked,
  });
};
