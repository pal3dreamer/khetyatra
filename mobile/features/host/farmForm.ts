/**
 * Create-farm draft + validation (docs/mobile/03 F7).
 *
 * Pure logic, deliberately free of React and React Native: the multi-section
 * form validates per section before allowing the host to advance, and these
 * rules are what the RTL tests pin.
 */

export interface FarmDraft {
  title: string;
  description: string;
  category: string;
  state: string;
  district: string;
  subdistrict: string;
  /** Optional — when absent the server falls back to static-geo centroids. */
  latitude?: number;
  longitude?: number;
  nightlyRate: string;
  maxGuests: number;
  amenities: string[];
}

export const CATEGORIES = ["Organic Farm", "Homestay", "Eco Lodge", "Campsite", "Orchard"];

export const AMENITIES = [
  "Organic Farm",
  "Safety Monitoring",
  "Escrow Protection",
  "Hot Water",
  "Power Backup",
  "Parking",
  "Meals",
  "Tents",
  "Guided Trails",
  "Wi-Fi",
];

export const EMPTY_DRAFT: FarmDraft = {
  title: "",
  description: "",
  category: CATEGORIES[0],
  state: "",
  district: "",
  subdistrict: "",
  nightlyRate: "",
  maxGuests: 2,
  amenities: ["Organic Farm", "Safety Monitoring", "Escrow Protection"],
};

export type FarmStep = 1 | 2 | 3 | 4;

export const STEP_TITLES: Record<FarmStep, string> = {
  1: "Basics",
  2: "Location",
  3: "Price & capacity",
  4: "Amenities & preview",
};

export type FieldErrors = Partial<Record<keyof FarmDraft | "gps", string>>;

/** Validate one section. Returns `{}` when the section may be left. */
export function validateFarmStep(step: FarmStep, draft: FarmDraft): FieldErrors {
  const errors: FieldErrors = {};

  if (step === 1) {
    if (draft.title.trim().length < 3) {
      errors.title = "Give the farmstay a name of at least 3 characters.";
    }
    if (draft.description.trim().length < 20) {
      errors.description = "Describe the place in at least 20 characters — guests decide from this.";
    }
  }

  if (step === 2) {
    if (!draft.state) errors.state = "Choose the state.";
    if (!draft.district) errors.district = "Choose the district.";
  }

  if (step === 3) {
    const rate = Number(draft.nightlyRate);
    if (!draft.nightlyRate.trim() || !Number.isFinite(rate) || rate <= 0) {
      errors.nightlyRate = "Set a nightly rate above ₹0.";
    } else if (rate > 100000) {
      errors.nightlyRate = "That rate looks too high — check the amount.";
    }
    if (!Number.isFinite(draft.maxGuests) || draft.maxGuests < 1) {
      errors.maxGuests = "At least one seat is required.";
    } else if (draft.maxGuests > 50) {
      errors.maxGuests = "Capacity caps at 50 guests per farmstay.";
    }
  }

  if (step === 4) {
    if (draft.amenities.length === 0) {
      errors.amenities = "Pick at least one amenity — the defaults are a good start.";
    }
  }

  return errors;
}

/** The exact body POSTed to `/farms` (numbers coerced, empties dropped). */
export function draftToPayload(draft: FarmDraft) {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category,
    state: draft.state,
    district: draft.district,
    subdistrict: draft.subdistrict || undefined,
    nightly_rate: Number(draft.nightlyRate),
    max_guests: draft.maxGuests,
    latitude: draft.latitude,
    longitude: draft.longitude,
    amenities: draft.amenities.length > 0 ? draft.amenities : undefined,
  };
}
