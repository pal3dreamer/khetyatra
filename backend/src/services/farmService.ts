import { supabase, safeInsert, isLiveSupabaseConfigured } from "../config/supabase.js";
import { Farm, StaticGeoReference } from "../types/index.js";
import { getBookedGuestsForRange, DEFAULT_NIGHTLY_RATE, DEFAULT_MAX_GUESTS } from "./bookingService.js";

// Hardcoded default center coordinates, used when a farm has no GPS and the
// static_geo_reference table has no match for its state/district/subdistrict.
const DEFAULT_GEO_REFS: StaticGeoReference[] = [
  { id: 1, state: "Uttarakhand", district: "Nainital", subdistrict: "Ramgarh", center_latitude: 29.426, center_longitude: 79.552 },
  { id: 2, state: "Uttarakhand", district: "Nainital", subdistrict: "Bhimtal", center_latitude: 29.351, center_longitude: 79.554 },
  { id: 3, state: "Uttarakhand", district: "Chamoli", subdistrict: "Joshimath", center_latitude: 30.556, center_longitude: 79.563 },
  { id: 4, state: "Kerala", district: "Wayanad", subdistrict: "Meppadi", center_latitude: 11.551, center_longitude: 76.131 },
  { id: 5, state: "Kerala", district: "Wayanad", subdistrict: "Kalpetta", center_latitude: 11.611, center_longitude: 76.082 },
  { id: 6, state: "Rajasthan", district: "Jaipur", subdistrict: "Amer", center_latitude: 26.985, center_longitude: 75.851 },
  { id: 7, state: "Arunachal Pradesh", district: "Lower Subansiri", subdistrict: "Ziro", center_latitude: 27.564, center_longitude: 93.834 },
];

export const getGeoFallback = async (state: string, district: string, subdistrict?: string) => {
  let query = supabase
    .from("static_geo_reference")
    .select("*")
    .ilike("state", state)
    .ilike("district", district);

  if (subdistrict) {
    query = query.ilike("subdistrict", subdistrict);
  }

  const { data } = await query.limit(1).maybeSingle();
  if (data) return data;

  const fallback = DEFAULT_GEO_REFS.find(
    (g) =>
      g.state.toLowerCase() === state.toLowerCase() &&
      g.district.toLowerCase() === district.toLowerCase() &&
      (!subdistrict || (g.subdistrict && g.subdistrict.toLowerCase() === subdistrict.toLowerCase()))
  );

  return fallback || { center_latitude: 28.6139, center_longitude: 77.209 };
};

export const listAllFarms = async (filters: {
  state?: string;
  district?: string;
  subdistrict?: string;
  category?: string;
  host_id?: number;
  // Mobile search (docs/mobile/01 CS-D) — all additive, web unaffected.
  q?: string;
  min_price?: number;
  max_price?: number;
  sort?: string; // price_asc | price_desc | newest
  near_lat?: number;
  near_lng?: number;
  radius_km?: number;
  amenities?: string[]; // must-have amenities (AND)
}) => {
  let query = supabase.from("farms").select("*, users(first_name, last_name, email, phone_number)");
  if (filters.host_id) query = query.eq("host_id", filters.host_id);
  if (filters.state) query = query.ilike("state", filters.state);
  if (filters.district) query = query.ilike("district", filters.district);
  if (filters.subdistrict) query = query.ilike("subdistrict", filters.subdistrict);
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.min_price !== undefined && Number.isFinite(filters.min_price)) {
    query = query.gte("nightly_rate", filters.min_price);
  }
  if (filters.max_price !== undefined && Number.isFinite(filters.max_price)) {
    query = query.lte("nightly_rate", filters.max_price);
  }

  // Keyword search across title/description/district. PostgREST `or=` values
  // cannot contain commas or parentheses — strip them from user input.
  if (filters.q) {
    const term = String(filters.q).replace(/[(),%]/g, " ").trim().slice(0, 80);
    if (term) {
      query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,district.ilike.%${term}%`);
    }
  }

  // Must-have amenities: amenities is a text[] column → `cs` contains operator.
  if (filters.amenities && filters.amenities.length > 0) {
    const wanted = filters.amenities.map((a) => String(a).trim()).filter(Boolean).slice(0, 20);
    if (wanted.length > 0) query = query.contains("amenities", wanted);
  }

  if (filters.sort === "price_asc") query = query.order("nightly_rate", { ascending: true });
  else if (filters.sort === "price_desc") query = query.order("nightly_rate", { ascending: false });
  else if (filters.sort === "newest") query = query.order("id", { ascending: false });

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  let rows = data || [];

  // Near-me search: bounding-box prefilter happened in SQL implicitly? No —
  // do the exact haversine filter + distance sort in JS (v1 scale: farms table
  // is small; radius queries are rare and always user-initiated).
  if (
    filters.near_lat !== undefined &&
    filters.near_lng !== undefined &&
    Number.isFinite(filters.near_lat) &&
    Number.isFinite(filters.near_lng)
  ) {
    const lat = filters.near_lat;
    const lng = filters.near_lng;
    const radius = Number.isFinite(filters.radius_km as number) ? (filters.radius_km as number) : 50;
    rows = rows
      .map((farm: any) => ({
        farm,
        distance_km:
          typeof farm.latitude === "number" && typeof farm.longitude === "number"
            ? haversineKm(lat, lng, farm.latitude, farm.longitude)
            : Number.POSITIVE_INFINITY,
      }))
      .filter((r) => r.distance_km <= radius)
      .sort((a, b) => a.distance_km - b.distance_km)
      .map((r) => ({ ...r.farm, distance_km: Math.round(r.distance_km * 10) / 10 }));
  }

  return rows;
};

/** Great-circle distance in km (same formula as the SQL haversine_km() helper). */
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const getFarmBySlug = async (slug: string) => {
  const { data, error } = await supabase
    .from("farms")
    .select("*, users(id, first_name, last_name, email, phone_number)")
    .eq("slug", slug)
    .single();
  if (error || !data) throw new Error("Farmstay not found");
  return data;
};

/** How many seats are left on this farm for a given stay window. */
export const getFarmAvailability = async (
  farm_id: number,
  stay_start_date: string,
  stay_end_date: string
) => {
  const { data: farm, error } = await supabase.from("farms").select("max_guests").eq("id", farm_id).single();
  if (error || !farm) throw new Error("Farmstay not found");

  const maxGuests = farm.max_guests ?? DEFAULT_MAX_GUESTS;
  const bookedGuests = await getBookedGuestsForRange(farm_id, stay_start_date, stay_end_date);

  return { maxGuests, bookedGuests, availableSeats: Math.max(0, maxGuests - bookedGuests) };
};

/**
 * Validates a `month` query parameter ("YYYY-MM" or "YYYY-MM-DD") and returns
 * its parts. Throws a 400 on a malformed value. Exported so controllers can
 * reject a bad parameter *before* spending a database round-trip on the farm.
 */
export const parseMonthParam = (month: string): { year: number; monthNum: number } => {
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(String(month || "").trim());
  if (!match) {
    const err: any = new Error("month must be YYYY-MM or YYYY-MM-DD");
    err.status = 400;
    throw err;
  }
  const year = Number(match[1]);
  const monthNum = Number(match[2]);
  if (monthNum < 1 || monthNum > 12) {
    const err: any = new Error("month must be between 01 and 12");
    err.status = 400;
    throw err;
  }
  return { year, monthNum };
};

/**
 * Month calendar for the mobile date picker (docs/mobile/01 CS-E).
 * `month` accepts "YYYY-MM" or "YYYY-MM-DD". Days with no availability row are
 * available at the farm's nightly rate; stale `held` rows (hold expired but not
 * yet swept) count as available.
 */
export const getFarmAvailabilityMonth = async (
  farm: { id: number; nightly_rate?: number | null; max_guests?: number | null },
  month: string
) => {
  const farm_id = farm.id;
  const nightlyRate = farm.nightly_rate ?? DEFAULT_NIGHTLY_RATE;
  const maxGuests = farm.max_guests ?? DEFAULT_MAX_GUESTS;
  const { year, monthNum } = parseMonthParam(month);

  const monthKey = `${year}-${String(monthNum).padStart(2, "0")}`;
  const firstDay = new Date(Date.UTC(year, monthNum - 1, 1));
  const lastDay = new Date(Date.UTC(year, monthNum, 0)); // day 0 of next month = last day
  const startStr = firstDay.toISOString().split("T")[0];
  const endStr = lastDay.toISOString().split("T")[0];
  const todayStr = new Date().toISOString().split("T")[0];

  let statusByDate = new Map<string, { status: string; price?: number }>();
  if (isLiveSupabaseConfigured()) {
    try {
      const { data } = await supabase
        .from("availability")
        .select("date, status, price, held_until")
        .eq("farm_id", farm_id)
        .gte("date", startStr)
        .lte("date", endStr);
      for (const row of data || []) {
        const holdExpired = row.status === "held" && row.held_until && new Date(row.held_until).getTime() < Date.now();
        statusByDate.set(row.date, {
          status: holdExpired ? "available" : row.status,
          price: row.price ?? undefined,
        });
      }
    } catch {
      // fall through: everything not explicitly booked shows as available
    }
  }

  const days: Array<{ date: string; status: string; price: number }> = [];
  for (let d = new Date(firstDay); d <= lastDay; d.setUTCDate(d.getUTCDate() + 1)) {
    const dateStr = d.toISOString().split("T")[0];
    const row = statusByDate.get(dateStr);
    let status = row?.status || "available";
    if (dateStr < todayStr) status = "past";
    days.push({ date: dateStr, status, price: row?.price ?? nightlyRate });
  }

  return { month: monthKey, max_guests: maxGuests, days };
};

/** Farmer-only: update the seat capacity on their own listing. */
export const updateFarmCapacity = async (hostId: number, slug: string, max_guests: number) => {
  if (!Number.isFinite(max_guests) || max_guests < 1) {
    const err: any = new Error("max_guests must be a positive number.");
    err.status = 400;
    throw err;
  }

  const { data: farm, error: fErr } = await supabase.from("farms").select("id, host_id").eq("slug", slug).single();
  if (fErr || !farm) throw new Error("Farmstay not found");

  if (farm.host_id !== hostId) {
    const err: any = new Error("You can only edit your own farmstay listings.");
    err.status = 403;
    throw err;
  }

  const { data: updated, error } = await supabase
    .from("farms")
    .update({ max_guests: Math.floor(max_guests), updated_at: new Date().toISOString() })
    .eq("id", farm.id)
    .select("*, users(first_name, last_name, email, phone_number)")
    .single();

  if (error) throw new Error(error.message);
  return updated;
};

export const createFarmListing = async (
  hostId: number,
  data: {
    title: string;
    description: string;
    state: string;
    district: string;
    subdistrict?: string;
    category?: string;
    nightly_rate: number;
    max_guests?: number;
    latitude?: number;
    longitude?: number;
    images?: string[];
    amenities?: string[];
    cancellation_policy?: string;
    emergency_contact?: string;
    regional_guidelines?: string;
  }
) => {
  const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Math.floor(Math.random() * 900 + 100);

  let lat = data.latitude;
  let lng = data.longitude;
  let usesFallback = false;

  // If host didn't provide GPS coordinates, fetch center coordinates from Static Geo Reference (CFD Host flow)
  if (!lat || !lng) {
    const geo = await getGeoFallback(data.state, data.district, data.subdistrict);
    lat = geo.center_latitude;
    lng = geo.center_longitude;
    usesFallback = true;
  }

  const farmPayload = {
    slug,
    host_id: hostId,
    title: data.title,
    description: data.description,
    state: data.state,
    district: data.district,
    subdistrict: data.subdistrict,
    category: data.category || "Organic Farm",
    latitude: lat,
    longitude: lng,
    uses_fallback_coords: usesFallback,
    nightly_rate: data.nightly_rate,
    max_guests: data.max_guests && data.max_guests > 0 ? Math.floor(data.max_guests) : DEFAULT_MAX_GUESTS,
    images: data.images && data.images.length > 0 ? data.images : ["https://picsum.photos/seed/" + slug + "/900/600"],
    amenities: data.amenities || ["Organic Farm", "Safety Monitoring", "Escrow Protection"],
    cancellation_policy: data.cancellation_policy || "Full refund 48h prior. 100% refund on disaster alerts.",
    emergency_contact: data.emergency_contact,
    regional_guidelines: data.regional_guidelines,
  };

  const { data: newFarm, error } = await safeInsert<Farm>("farms", farmPayload);
  if (error) throw new Error(error.message);
  return newFarm;
};
