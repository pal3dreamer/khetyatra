import { Request, Response } from "express";
import {
  listAllFarms,
  getFarmBySlug,
  createFarmListing,
  getFarmAvailability,
  getFarmAvailabilityMonth,
  parseMonthParam,
  updateFarmCapacity,
} from "../services/farmService.js";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";
import { parsePaging, pageEnvelope, pagingMeta } from "../services/pagination.js";

export const getFarms = async (req: Request, res: Response): Promise<void> => {
  const { state, district, subdistrict, category, host_id, q, min_price, max_price, sort, near_lat, near_lng, radius_km, amenities } = req.query;
  const farms = await listAllFarms({
    state: state as string,
    district: district as string,
    subdistrict: subdistrict as string,
    category: category as string,
    host_id: host_id ? Number(host_id) : undefined,
    q: q as string,
    min_price: min_price !== undefined ? Number(min_price) : undefined,
    max_price: max_price !== undefined ? Number(max_price) : undefined,
    sort: sort as string,
    near_lat: near_lat !== undefined ? Number(near_lat) : undefined,
    near_lng: near_lng !== undefined ? Number(near_lng) : undefined,
    radius_km: radius_km !== undefined ? Number(radius_km) : undefined,
    amenities: typeof amenities === "string" ? amenities.split(",").map((a) => a.trim()).filter(Boolean) : undefined,
  });

  const paging = parsePaging(req.query as Record<string, any>);
  const page = pageEnvelope(farms, paging);
  res.status(200).json({
    success: true,
    count: page.data.length,
    data: page.data,
    ...pagingMeta(paging, page),
  });
};

export const getFarm = async (req: Request, res: Response): Promise<void> => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const farm = await getFarmBySlug(slug);
  res.status(200).json({ success: true, data: farm });
};

export const createFarm = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const hostId = mustUser(req).id;
  const newFarm = await createFarmListing(hostId, req.body);
  res.status(201).json({ success: true, data: newFarm });
};

export const getAvailability = async (req: Request, res: Response): Promise<void> => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const checkIn = req.query.checkIn as string;
  const checkOut = req.query.checkOut as string;
  const month = req.query.month as string;

  // Validate the request shape before touching the database: a bad parameter
  // must be a 400 regardless of whether the farm exists.
  if (!month && (!checkIn || !checkOut)) {
    res.status(400).json({ success: false, error: "Provide either month (YYYY-MM) or both checkIn and checkOut query params" });
    return;
  }
  if (month) {
    parseMonthParam(month); // throws a 400 for a malformed month
  }

  const farm = await getFarmBySlug(slug);

  // Mobile date picker: full month calendar (docs/mobile/01 CS-E).
  if (month) {
    const calendar = await getFarmAvailabilityMonth(farm, month);
    res.status(200).json({ success: true, data: calendar });
    return;
  }

  const availability = await getFarmAvailability(farm.id, checkIn, checkOut);
  res.status(200).json({ success: true, data: availability });
};

export const updateCapacity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const hostId = req.user?.id;
  if (!hostId) {
    res.status(401).json({ success: false, error: "Access token missing or invalid" });
    return;
  }
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const updated = await updateFarmCapacity(hostId, slug, Number(req.body.max_guests));
  res.status(200).json({ success: true, data: updated });
};

export const getFarmRisk = async (req: Request, res: Response): Promise<void> => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const date = req.query.date as string;
  const { getFarmDetailedRisk } = await import("../services/safetyService.js");
  const risk = await getFarmDetailedRisk(slug, date);
  res.status(200).json({ success: true, data: risk });
};

