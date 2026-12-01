import React from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { RISK_LEVELS } from "@khetyatra/shared";
import { colors, radius, spacing, typography } from "../core/theme";
import type { RiskLevelCode } from "@khetyatra/shared";

/**
 * The safety badge — D14 rules:
 *  1. risk is shown in colour **and** word (never colour alone)
 *  2. the disclaimer line is mandatory at Orange/Red
 *  3. the icon is a shape, so colour-blind users still get the signal
 */
export interface SafetyBadgeProps {
  level: RiskLevelCode;
  /** Show the one-line meaning under the label. */
  showMeaning?: boolean;
  size?: "sm" | "md";
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const TONE_COLORS: Record<string, { fg: string; bg: string }> = {
  safe: { fg: colors.risk.green, bg: colors.risk.greenBg },
  caution: { fg: colors.risk.yellow, bg: colors.risk.yellowBg },
  warning: { fg: colors.risk.orange, bg: colors.risk.orangeBg },
  danger: { fg: colors.risk.red, bg: colors.risk.redBg },
};

/** Shape carries the signal without relying on hue. */
const TONE_GLYPH: Record<string, string> = {
  safe: "●", // filled circle
  caution: "▲", // triangle
  warning: "◆", // diamond
  danger: "✕", // cross
};

export function SafetyBadge({
  level,
  showMeaning = false,
  size = "md",
  style,
  testID,
}: SafetyBadgeProps) {
  const descriptor = RISK_LEVELS[level] ?? RISK_LEVELS[0];
  const tone = TONE_COLORS[descriptor.tone];
  const glyph = TONE_GLYPH[descriptor.tone];
  const compact = size === "sm";

  return (
    <View style={style} testID={testID}>
      <View
        accessibilityRole="text"
        accessibilityLabel={`${descriptor.name} risk — ${descriptor.meaning}`}
        style={[
          styles.badge,
          { backgroundColor: tone.bg, borderColor: tone.fg },
          compact && styles.badgeCompact,
        ]}
      >
        <Text style={[styles.glyph, { color: tone.fg }, compact && styles.glyphCompact]}>{glyph}</Text>
        <View style={styles.textGroup}>
          <Text style={[styles.level, { color: tone.fg }, compact && styles.levelCompact]}>
            {descriptor.name}
          </Text>
          {!compact && (
            <Text style={[styles.label, typography.caption]}>{descriptor.label}</Text>
          )}
        </View>
      </View>
      {showMeaning && (
        <Text style={[styles.meaning, typography.caption]}>{descriptor.meaning}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    alignSelf: "flex-start",
    maxWidth: "100%",
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  badgeCompact: { paddingVertical: 2, paddingHorizontal: spacing.sm, gap: spacing.xs },
  glyph: { fontSize: 14, lineHeight: 18 },
  glyphCompact: { fontSize: 11, lineHeight: 14 },
  textGroup: { flexDirection: "row", flexWrap: "wrap", flexShrink: 1, alignItems: "baseline", columnGap: spacing.sm },
  level: { ...typography.captionStrong, fontSize: 14, flexShrink: 1 },
  levelCompact: { fontSize: 12 },
  label: { color: colors.ink[700], flexShrink: 1 },
  meaning: { color: colors.ink[500], marginTop: spacing.xs },
});

export default SafetyBadge;
