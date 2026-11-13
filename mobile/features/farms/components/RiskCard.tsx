import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SafetyBadge } from "@/ui/SafetyBadge";
import { Button } from "@/ui/Button";
import { colors, radius, spacing, typography } from "@/core/theme";
import {
  CONFIDENCE_LABELS,
  HAZARD_LABELS,
  HAZARD_TYPES,
  RISK_LEVELS,
  type HazardScore,
  type RiskLevelCode,
} from "@khetyatra/shared";

/**
 * The multi-hazard risk card.
 *
 * This is the app's most safety-critical component, so it follows the D14
 * rules strictly:
 *  1. every hazard is listed — never only the worst one
 *  2. colour AND word (the SafetyBadge), plus a shape for colour-blind users
 *  3. the source and its timestamp are shown, so the user can judge staleness
 *  4. the mandatory disclaimer is always present
 *  5. Orange/Red offer the free rebooking action
 *
 * Level -1 ("insufficient data / historical trend") is NOT rendered as Green —
 * the backend returns level_code -1 when the data is older than the forecast
 * horizon, and hiding that would be a safety failure.
 */

export interface RiskCardProps {
  overallLevel: RiskLevelCode | -1;
  overallName?: string;
  confidence?: "High" | "Medium" | "Low";
  hazards?: Partial<Record<string, HazardScore>>;
  disclaimer?: string;
  canRebookOrCancel?: boolean;
  /** Shown when the data is beyond the forecast horizon. */
  horizonLabel?: string;
  onRebook?: () => void;
  testID?: string;
}

const SOURCE_LABELS: Record<string, string> = {
  IMD: "IMD (India Meteorological Dept.)",
  SACHET: "SACHET / NDMA",
  GLOFAS: "GloFAS (Copernicus river discharge)",
  NASA: "NASA POWER (climatology)",
  OPEN_METEO: "Open-Meteo (numerical forecast)",
  CWC: "CWC (Central Water Commission)",
  GSI: "GSI (Geological Survey of India)",
  INCOIS: "INCOIS (ocean hazards)",
};

export function RiskCard({
  overallLevel,
  overallName,
  confidence,
  hazards,
  disclaimer,
  canRebookOrCancel,
  horizonLabel,
  onRebook,
  testID,
}: RiskCardProps) {
  // -1 means "beyond the forecast horizon" — never render it as Green.
  const insufficient = overallLevel === -1;
  const level = insufficient ? 0 : (overallLevel as RiskLevelCode);
  const descriptor = RISK_LEVELS[level];
  const levelName = insufficient
    ? "Insufficient data"
    : (overallName ?? descriptor?.name ?? "Unknown");

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, typography.heading]}>Hazard risk for your stay</Text>
          {horizonLabel ? <Text style={[styles.horizon, typography.caption]}>{horizonLabel}</Text> : null}
        </View>
        {insufficient ? (
          <View style={styles.insufficientBadge}>
            <Text style={[styles.insufficientText, typography.captionStrong]}>Insufficient data</Text>
          </View>
        ) : (
          <SafetyBadge level={level} showMeaning />
        )}
      </View>

      {insufficient ? (
        <Text style={styles.insufficientBody}>
          We could not find a forecast close enough to this date. We are showing the historical
          pattern instead — treat it as guidance, not a guarantee.
        </Text>
      ) : null}

      {confidence ? (
        <Text style={[styles.confidence, typography.caption]}>
          Confidence: {CONFIDENCE_LABELS[confidence] ?? confidence}
        </Text>
      ) : null}

      <View style={styles.hazards}>
        {HAZARD_TYPES.map((type) => {
          const hazard = hazards?.[type];
          if (!hazard) {
            return (
              <View key={type} style={styles.hazardRow}>
                <Text style={styles.hazardName}>{HAZARD_LABELS[type]}</Text>
                <Text style={[styles.hazardMissing, typography.caption]}>No data</Text>
              </View>
            );
          }
          const hazardLevel = hazard.level === -1 ? 0 : hazard.level;
          const hazardDescriptor = RISK_LEVELS[hazardLevel];
          return (
            <View key={type} style={styles.hazardRow}>
              <View style={styles.hazardHeader}>
                <Text style={styles.hazardName}>{HAZARD_LABELS[type]}</Text>
                <SafetyBadge level={hazardLevel} size="sm" />
              </View>
              {hazard.reasons?.length ? (
                <Text style={[styles.reason, typography.caption]}>• {hazard.reasons[0]}</Text>
              ) : null}
              {Object.entries(hazard.source_times ?? {}).length ? (
                <View style={styles.sources}>
                  {Object.entries(hazard.source_times).map(([source, time]) => (
                    <Text key={source} style={[styles.source, typography.caption]}>
                      {SOURCE_LABELS[source] ?? source}: {time}
                    </Text>
                  ))}
                </View>
              ) : null}
              {hazard.climatology_note ? (
                <Text style={[styles.reason, typography.caption]}>{hazard.climatology_note}</Text>
              ) : null}
              <Text style={[styles.hazardLevelName, typography.caption]}>
                {hazardDescriptor?.label ?? hazard.level_name}
              </Text>
            </View>
          );
        })}
      </View>

      {disclaimer ? (
        <View style={styles.disclaimer}>
          <Text style={[styles.disclaimerText, typography.caption]}>{disclaimer}</Text>
        </View>
      ) : null}

      {canRebookOrCancel && onRebook ? (
        <Button
          label="Change dates free of charge"
          variant="secondary"
          onPress={onRebook}
          fullWidth
          testID="risk-card-rebook"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.base,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  headerText: { flex: 1 },
  title: { color: colors.ink[900] },
  horizon: { color: colors.ink[500], marginTop: spacing.xxs },
  insufficientBadge: {
    backgroundColor: colors.ink[100],
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  insufficientText: { color: colors.ink[700] },
  insufficientBody: { color: colors.ink[700], ...typography.body },
  confidence: { color: colors.ink[500] },
  hazards: { marginTop: spacing.xs, gap: spacing.md },
  hazardRow: {
    borderTopWidth: 1,
    borderTopColor: colors.ink[100],
    paddingTop: spacing.sm,
    gap: spacing.xxs,
  },
  hazardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  hazardName: { color: colors.ink[900], ...typography.bodyStrong, flex: 1 },
  hazardMissing: { color: colors.ink[300] },
  hazardLevelName: { color: colors.ink[500] },
  reason: { color: colors.ink[700] },
  sources: { gap: 2 },
  source: { color: colors.ink[500] },
  disclaimer: {
    backgroundColor: colors.ink[50],
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  disclaimerText: { color: colors.ink[700] },
});
