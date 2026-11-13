/**
 * Domain types shared by the web app and the mobile app.
 *
 * These mirror the backend's JSON shapes (docs/mobile/01) after the normalizer
 * layer in `normalizers.ts` has translated snake_case → camelCase.
 */

// ── Farms ────────────────────────────────────────────────────────────────────

export type SafetyStatus = "safe" | "moderate" | "high";

export interface Farm {
  id?: number;
  slug: string;
  name: string;
  location: string;
  state: string;
  district: string;
  subDistrict: string;
  category: string;
  pricePerNight: number;
  maxGuests: number;
  safety: SafetyStatus;
  host: string;
  hostId?: string | number;
  summary: string;
  images: string[];
  amenities: string[];
  cancellationPolicy: string;
  emergencyContact: string;
  regionalGuidelines: string;
  latitude?: number;
  longitude?: number;
  usesFallbackCoords?: boolean;
}

// ── Bookings ─────────────────────────────────────────────────────────────────

export type BookingStatus =
  | "upcoming"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "weather_rescheduled"
  | "weather_cancelled"
  | "Draft"
  | "Held";

export type EscrowStatus = "Held_In_Escrow" | "Released_To_Host" | "Refunded_To_Guest";

export interface Booking {
  id: string;
  farmSlug: string;
  farmName: string;
  location: string;
  image: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  total: number;
  status: BookingStatus;
  escrowStatus?: EscrowStatus;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
}

// ── Multi-hazard risk ────────────────────────────────────────────────────────

export type HazardType = "landslide" | "flood" | "cyclone" | "heat" | "thunderstorm";
export type RiskLevelCode = 0 | 1 | 2 | 3;
/**
 * -1 means "insufficient data / beyond the forecast horizon". It is NOT a
 * safe level and must never be rendered as Green (the backend's invariant 3).
 */
export type RiskLevel = RiskLevelCode | -1;
export type RiskLevelName = "Green" | "Yellow" | "Orange" | "Red";
export type RiskConfidence = "High" | "Medium" | "Low";

export const HAZARD_TYPES: HazardType[] = [
  "landslide",
  "flood",
  "cyclone",
  "heat",
  "thunderstorm",
];

export interface HazardScore {
  id?: number;
  farm_id: number;
  hazard: HazardType;
  date: string;
  level: RiskLevel;
  level_name: RiskLevelName;
  confidence: RiskConfidence;
  horizon_label: "Forecast" | "Early estimate" | "Historical trend" | "Insufficient data";
  reasons: string[];
  source_times: Record<string, string>;
  disclaimer: string;
  climatology_note?: string;
  can_rebook_or_cancel?: boolean;
  computed_at: string;
}

export interface OfficialAlert {
  id: number;
  cap_id: string;
  source: "SACHET" | "IMD" | "CWC" | "GSI" | "INCOIS";
  event: string;
  level: "Yellow" | "Orange" | "Red";
  level_code: 1 | 2 | 3;
  polygon_coordinates?: [number, number][];
  district_code?: string;
  district_name?: string;
  state?: string;
  headline: string;
  description: string;
  effective: string;
  expires: string;
  status: "Actual" | "Update" | "Cancel" | "Test";
  raw_xml?: string;
}

export interface FarmRiskOverview {
  farm_id: number;
  farm_title: string;
  date: string;
  overall_level: RiskLevel;
  overall_level_name: RiskLevelName;
  overall_confidence: RiskConfidence;
  hazards: Record<HazardType, HazardScore>;
  disclaimer: string;
  can_rebook_or_cancel: boolean;
  official_alert_floor_applied: boolean;
  active_official_alert?: OfficialAlert | null;
}

// ── Warnings & reports ──────────────────────────────────────────────────────

export type WarningSource = "Automated_CNN" | "Manual_Host";
export type WarningStatus = "Active" | "Expired" | "Revoked";
export type ReportSeverity = "Low" | "Medium" | "High" | "Critical";

export interface Warning {
  id: string;
  warningSource: WarningSource;
  reportId?: string;
  hostId?: string;
  farmSlug?: string;
  farmName?: string;
  epicenterLat: number;
  epicenterLng: number;
  impactRadiusKm: number;
  issuedAt: string;
  expiresAt: string;
  status: WarningStatus;
  severity: ReportSeverity;
  title: string;
  description: string;
  affectedFarmsCount: number;
  affectedBookingsCount: number;
}

export interface LandslideReport {
  id: string;
  location: string;
  lat: number;
  lng: number;
  severity: ReportSeverity;
  reportedAt: string;
  status: string;
  cnnConfidenceScore?: number;
  uploadedBy?: string;
  imageS3Url?: string;
}

// ── Availability ────────────────────────────────────────────────────────────

export type AvailabilityStatus = "available" | "booked" | "held" | "past";

export interface AvailabilityDay {
  date: string;
  status: AvailabilityStatus;
  price: number;
}

export interface AvailabilityMonth {
  month: string;
  max_guests: number;
  days: AvailabilityDay[];
}

export interface AvailabilityWindow {
  maxGuests: number;
  bookedGuests: number;
  availableSeats: number;
}

// ── Auth & session ───────────────────────────────────────────────────────────

export type UserType = "guest" | "host" | "admin";

export interface SessionUser {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  user_type: UserType;
  is_verified?: boolean;
  created_at?: string;
}

export interface Session {
  token: string;
  refresh_token: string;
  user?: SessionUser;
}

// ── Notifications ────────────────────────────────────────────────────────────

export type NotificationSeverity = "info" | "warning" | "emergency";

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  severity: NotificationSeverity;
  isRead: boolean;
  createdAt: string;
  warningId?: number | null;
  bookingId?: number | null;
  status?: "sent" | "failed" | null;
}

export interface PushPayload {
  kind: "alert" | "booking" | "report" | "system";
  notification_id?: number;
  severity?: string;
  deep_link?: string;
}
