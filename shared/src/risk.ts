/**
 * Risk vocabulary shared by web and mobile.
 *
 * The backend is the only authority on a risk level; this module is the shared
 * *presentation* layer so a Green card looks the same in both apps, and so the
 * D14 rules (colour **and** word, mandatory disclaimer) cannot drift.
 */
import type { HazardType, RiskLevelCode, RiskLevelName, RiskConfidence } from "./types.ts";

export interface RiskLevelDescriptor {
  code: RiskLevelCode;
  name: RiskLevelName;
  /** Short label for chips. */
  label: string;
  /** One-line meaning shown under the chip. */
  meaning: string;
  /** Tailwind-ish tokens the theme maps to real colours. */
  tone: "safe" | "caution" | "warning" | "danger";
  /** Rebooking is offered from this level up (weather-aware policy). */
  rebookingAllowed: boolean;
}

export const RISK_LEVELS: Record<RiskLevelCode, RiskLevelDescriptor> = {
  0: {
    code: 0,
    name: "Green",
    label: "Low risk",
    meaning: "No significant hazard expected for this date.",
    tone: "safe",
    rebookingAllowed: false,
  },
  1: {
    code: 1,
    name: "Yellow",
    label: "Caution",
    meaning: "Conditions worth watching; plan with flexibility.",
    tone: "caution",
    rebookingAllowed: false,
  },
  2: {
    code: 2,
    name: "Orange",
    label: "Warning",
    meaning: "Serious hazard likely — free rebooking is available.",
    tone: "warning",
    rebookingAllowed: true,
  },
  3: {
    code: 3,
    name: "Red",
    label: "Danger",
    meaning: "Severe hazard — free rebooking or cancellation is available.",
    tone: "danger",
    rebookingAllowed: true,
  },
};

/** Level 1+ means "not safe to travel without reading the detail". */
export function isElevated(code: RiskLevelCode): boolean {
  return code >= 1;
}

/** Orange or Red — the levels that unlock the weather-aware rebooking flow. */
export function isRebookingEligible(code: RiskLevelCode): boolean {
  return RISK_LEVELS[code]?.rebookingAllowed ?? false;
}

export const HAZARD_LABELS: Record<HazardType, string> = {
  landslide: "Landslide & Rockfall",
  flood: "River & Flash Flood",
  cyclone: "Cyclone & High Wind",
  heat: "Extreme Heat",
  thunderstorm: "Thunderstorm & Lightning",
};

export const CONFIDENCE_LABELS: Record<RiskConfidence, string> = {
  High: "High confidence",
  Medium: "Moderate confidence",
  Low: "Low confidence",
};

/** The -1 level the backend returns for dates beyond the forecast horizon. */
export const HISTORICAL_TREND_LABEL = "Historical trend";
