/**
 * Normalizers: backend JSON (snake_case) → shared domain types (camelCase).
 *
 * The web app and the mobile app must agree on every field, or the same API
 * response renders differently in each. These functions are the single place
 * that translation happens; both apps call them.
 *
 * Every normalizer is total: a missing/garbage field yields a safe default
 * rather than `undefined` blowing up a render.
 */
import type {
  AppNotification,
  AvailabilityDay,
  AvailabilityMonth,
  Booking,
  Farm,
  LandslideReport,
  SessionUser,
  Warning,
} from "./types.ts";

const num = (value: unknown, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" && value.length > 0 ? value : fallback;

const bool = (value: unknown): boolean => value === true || value === "true" || value === 1;

const arr = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

/** Backend image fields have moved around; accept every spelling. */
function firstImage(raw: any): string {
  const candidates = [raw?.image_s3_url, raw?.imageS3Url, raw?.photo_url, raw?.photoUrl];
  for (const c of candidates) {
    if (typeof c === "string" && c.length > 0) return c;
  }
  return "";
}

export function normalizeFarm(raw: any): Farm {
  const title = str(raw?.title ?? raw?.name, "Farmstay");
  const slug = str(raw?.slug, title.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const district = str(raw?.district);
  const state = str(raw?.state);
  const subDistrict = str(raw?.subdistrict ?? raw?.subDistrict);
  const location = `${subDistrict ? `${subDistrict}, ` : ""}${district}, ${state}`.replace(/,\s*$/, "").trim();

  let hostName = "Host";
  if (raw?.users) {
    hostName = `${str(raw.users.first_name)} ${str(raw.users.last_name)}`.trim() || "Host";
  } else if (raw?.host) {
    hostName = String(raw.host);
  }

  const images = arr<string>(raw?.images).filter(Boolean);
  const amenities = arr<string>(raw?.amenities).filter(Boolean);

  return {
    id: raw?.id != null ? num(raw.id, 0) : undefined,
    slug,
    name: title,
    location: location || "India",
    state,
    district,
    subDistrict,
    category: str(raw?.category, "Organic Farm"),
    pricePerNight: num(raw?.nightly_rate ?? raw?.pricePerNight, 4500),
    maxGuests: num(raw?.max_guests ?? raw?.maxGuests, 10),
    safety: (str(raw?.safety, "safe") as Farm["safety"]) ?? "safe",
    host: hostName,
    hostId: raw?.host_id != null ? String(raw.host_id) : raw?.hostId,
    summary: str(raw?.description ?? raw?.summary),
    images: images.length > 0 ? images : [],
    amenities,
    cancellationPolicy: str(raw?.cancellation_policy ?? raw?.cancellationPolicy),
    emergencyContact: str(raw?.emergency_contact ?? raw?.emergencyContact),
    regionalGuidelines: str(raw?.regional_guidelines ?? raw?.regionalGuidelines),
    latitude: raw?.latitude != null ? num(raw.latitude, undefined as any) : undefined,
    longitude: raw?.longitude != null ? num(raw.longitude, undefined as any) : undefined,
    usesFallbackCoords: bool(raw?.uses_fallback_coords ?? raw?.usesFallbackCoords),
  };
}

export function normalizeBooking(raw: any): Booking {
  const farm = raw?.farms ?? raw?.farm ?? {};
  return {
    id: String(raw?.id ?? raw?.booking_code ?? ""),
    farmSlug: str(farm.slug ?? raw?.farm_slug ?? raw?.farmSlug),
    farmName: str(farm.title ?? raw?.farm_name ?? raw?.farmName, "Farmstay"),
    location: str(farm.location ?? raw?.location),
    image: firstImage(farm) || firstImage(raw),
    checkIn: str(raw?.stay_start_date ?? raw?.checkIn ?? raw?.check_in),
    checkOut: str(raw?.stay_end_date ?? raw?.checkOut ?? raw?.check_out),
    guests: num(raw?.total_guests ?? raw?.guests, 1),
    total: num(raw?.total_amount ?? raw?.total_charged ?? raw?.total, 0),
    status: (str(raw?.current_status ?? raw?.status, "Draft") as Booking["status"]) ?? "Draft",
    escrowStatus: (raw?.escrow_status ?? raw?.escrowStatus ?? undefined) as Booking["escrowStatus"],
    guestName: str(raw?.guest_name ?? raw?.guestName) || undefined,
    guestEmail: str(raw?.guest_email ?? raw?.guestEmail) || undefined,
    guestPhone: str(raw?.guest_phone ?? raw?.guestPhone) || undefined,
  };
}

export function normalizeWarning(raw: any): Warning {
  const farm = raw?.farms ?? raw?.farm ?? {};
  const impactRadius = num(raw?.impact_radius_km ?? raw?.impactRadiusKm, 15);
  return {
    id: String(raw?.warning_code ?? raw?.id ?? ""),
    warningSource: (str(raw?.warning_source ?? raw?.warningSource, "Automated_CNN") as Warning["warningSource"]),
    reportId: raw?.report_id != null ? String(raw.report_id) : raw?.reportId,
    hostId: raw?.host_id != null ? String(raw.host_id) : raw?.hostId,
    farmSlug: str(farm.slug ?? raw?.farmSlug) || undefined,
    farmName: str(farm.title ?? raw?.farmName) || undefined,
    epicenterLat: num(raw?.epicenter_lat ?? raw?.epicenterLat, 0),
    epicenterLng: num(raw?.epicenter_lng ?? raw?.epicenterLng, 0),
    impactRadiusKm: impactRadius,
    issuedAt: str(raw?.issued_at ?? raw?.issuedAt),
    expiresAt: str(raw?.expires_at ?? raw?.expiresAt),
    status: (str(raw?.status, "Active") as Warning["status"]) ?? "Active",
    severity: (str(raw?.severity, "High") as Warning["severity"]) ?? "High",
    title: str(raw?.title, "Hazard Alert"),
    description: str(raw?.description),
    affectedFarmsCount: num(raw?.affectedFarmsCount, impactRadius > 10 ? 2 : 1),
    affectedBookingsCount: num(raw?.affectedBookingsCount, impactRadius > 10 ? 3 : 1),
  };
}

export function normalizeReport(raw: any): LandslideReport {
  return {
    id: String(raw?.id ?? raw?.report_code ?? ""),
    location: str(raw?.location),
    lat: num(raw?.latitude ?? raw?.lat, 0),
    lng: num(raw?.longitude ?? raw?.lng, 0),
    severity: (str(raw?.severity, "Medium") as LandslideReport["severity"]) ?? "Medium",
    reportedAt: str(raw?.reported_at ?? raw?.reportedAt),
    status: str(raw?.status, "pending_moderation"),
    cnnConfidenceScore: raw?.cnn_confidence_score != null ? num(raw.cnn_confidence_score, 0) : undefined,
    uploadedBy: str(raw?.users?.first_name ?? raw?.uploadedBy) || undefined,
    imageS3Url: firstImage(raw) || undefined,
  };
}

export function normalizeNotification(raw: any): AppNotification {
  return {
    id: num(raw?.id, 0),
    title: str(raw?.title, "Notification"),
    message: str(raw?.message_content ?? raw?.message),
    severity: (str(raw?.severity, "info") as AppNotification["severity"]) ?? "info",
    isRead: bool(raw?.is_read ?? raw?.isRead),
    createdAt: str(raw?.dispatched_at ?? raw?.createdAt),
    warningId: raw?.warning_id ?? null,
    bookingId: raw?.related_booking_id ?? null,
    status: (raw?.status ?? null) as AppNotification["status"],
  };
}

export function normalizeUser(raw: any): SessionUser {
  return {
    id: num(raw?.id, 0),
    email: str(raw?.email),
    first_name: str(raw?.first_name) || undefined,
    last_name: str(raw?.last_name) || undefined,
    phone_number: str(raw?.phone_number) || undefined,
    user_type: (str(raw?.user_type, "guest") as SessionUser["user_type"]) ?? "guest",
    is_verified: bool(raw?.is_verified),
    created_at: str(raw?.created_at) || undefined,
  };
}

export function normalizeAvailabilityMonth(raw: any): AvailabilityMonth {
  const days = arr<any>(raw?.days).map(
    (d): AvailabilityDay => ({
      date: str(d?.date),
      status: (str(d?.status, "available") as AvailabilityDay["status"]) ?? "available",
      price: num(d?.price, 0),
    })
  );
  return {
    month: str(raw?.month),
    max_guests: num(raw?.max_guests, 0),
    days,
  };
}
