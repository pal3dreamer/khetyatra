import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SafetyBadge } from "@/ui/SafetyBadge";
import { Button } from "@/ui/Button";
import { colors, elevation, radius, spacing, typography } from "@/core/theme";
import "@/core/i18n";
import {
  CONFIDENCE_LABELS,
  HAZARD_LABELS,
  HAZARD_TYPES,
  RISK_LEVELS,
  type HazardScore,
  type HazardType,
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

/** i18n keys for the source names shown under each hazard. */
const SOURCE_KEYS: Record<string, string> = {
  IMD: "risk.sources.imd",
  SACHET: "risk.sources.sachet",
  GLOFAS: "risk.sources.glofas",
  NASA: "risk.sources.nasa",
  OPEN_METEO: "risk.sources.openMeteo",
  CWC: "risk.sources.cwc",
  GSI: "risk.sources.gsi",
  INCOIS: "risk.sources.incois",
};

/** i18n keys for the five hazard names (English falls back to HAZARD_LABELS). */
const HAZARD_KEYS: Record<HazardType, string> = {
  landslide: "risk.hazards.landslide",
  flood: "risk.hazards.flood",
  cyclone: "risk.hazards.cyclone",
  heat: "risk.hazards.heat",
  thunderstorm: "risk.hazards.thunderstorm",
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
  const { t } = useTranslation();

  const hazardLabel = (hazardType: HazardType) =>
    HAZARD_KEYS[hazardType] ? t(HAZARD_KEYS[hazardType]) : HAZARD_LABELS[hazardType];

  // -1 means "beyond the forecast horizon" — never render it as Green.
  const insufficient = overallLevel === -1;
  const level = insufficient ? 0 : (overallLevel as RiskLevelCode);
  const descriptor = RISK_LEVELS[level];
  const levelName = insufficient
    ? t("risk.insufficientData")
    : (overallName ??
      (descriptor
        ? t(`risk.levelNames.${descriptor.name.toLowerCase()}`)
        : t("risk.unknown")));

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, typography.heading]}>{t("risk.title")}</Text>
          {horizonLabel ? <Text style={[styles.horizon, typography.caption]}>{horizonLabel}</Text> : null}
        </View>
        {insufficient ? (
          <View style={styles.insufficientBadge}>
            <Text style={[styles.insufficientText, typography.captionStrong]}>
              {t("risk.insufficientData")}
            </Text>
          </View>
        ) : (
          <SafetyBadge level={level} showMeaning />
        )}
      </View>

      {insufficient ? (
        <Text style={styles.insufficientBody}>{t("risk.insufficientBody")}</Text>
      ) : null}

      {confidence ? (
        <Text style={[styles.confidence, typography.caption]}>
          {t("risk.confidence", {
            value: CONFIDENCE_LABELS[confidence]
              ? t(`risk.confidenceLevels.${confidence.toLowerCase()}`)
              : confidence,
          })}
        </Text>
      ) : null}

      <View style={styles.hazards}>
        {HAZARD_TYPES.map((type) => {
          const hazard = hazards?.[type];
          if (!hazard) {
            return (
              <View key={type} style={styles.hazardRow}>
                <Text style={styles.hazardName}>{hazardLabel(type)}</Text>
                <Text style={[styles.hazardMissing, typography.caption]}>{t("risk.noData")}</Text>
              </View>
            );
          }
          const hazardLevel = hazard.level === -1 ? 0 : hazard.level;
          const hazardDescriptor = RISK_LEVELS[hazardLevel];
          return (
            <View key={type} style={styles.hazardRow}>
              <View style={styles.hazardHeader}>
                <Text style={styles.hazardName}>{hazardLabel(type)}</Text>
                <SafetyBadge level={hazardLevel} size="sm" />
              </View>
              {hazard.reasons?.length ? (
                <Text style={[styles.reason, typography.caption]}>• {hazard.reasons[0]}</Text>
              ) : null}
              {Object.entries(hazard.source_times ?? {}).length ? (
                <View style={styles.sources}>
                  {Object.entries(hazard.source_times).map(([source, time]) => (
                    <Text key={source} style={[styles.source, typography.caption]}>
                      {SOURCE_KEYS[source] ? t(SOURCE_KEYS[source]) : source}: {time}
                    </Text>
                  ))}
                </View>
              ) : null}
              {hazard.climatology_note ? (
                <Text style={[styles.reason, typography.caption]}>{hazard.climatology_note}</Text>
              ) : null}
              <Text style={[styles.hazardLevelName, typography.caption]}>
                {hazardDescriptor
                  ? t(`risk.levelLabels.${hazardDescriptor.tone}`)
                  : t(`risk.levelNames.${hazard.level_name.toLowerCase()}`, {
                      defaultValue: hazard.level_name,
                    })}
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
          label={t("risk.changeDatesFree")}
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
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.base,
    gap: spacing.sm,
    ...elevation.card,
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
  hazardMissing: { color: colors.ink[500] },
  hazardLevelName: { color: colors.ink[500] },
  reason: { color: colors.ink[700] },
  sources: { gap: 2 },
  source: { color: colors.ink[500] },
  disclaimer: {
    backgroundColor: colors.ink[50],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  disclaimerText: { color: colors.ink[700] },
});
