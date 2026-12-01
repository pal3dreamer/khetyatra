import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts, radius, spacing, HIT_SIZE } from "../core/theme";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: "neutral" | "brand" | "warning" | "danger";
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const TONES = {
  neutral: { fg: colors.ink[700], bg: colors.ink[100], border: colors.ink[200] },
  brand: { fg: colors.brand[800], bg: colors.brand[50], border: colors.brand[200] },
  warning: { fg: colors.warning, bg: colors.warningBg, border: colors.warningBg },
  danger: { fg: colors.danger, bg: colors.dangerBg, border: colors.dangerBg },
} as const;

/** Segmented-pill filter chips: solid brand when selected, warm bone at rest. */
export function Chip({ label, selected = false, onPress, tone = "neutral", style, testID }: ChipProps) {
  const palette = TONES[tone];
  const background = selected ? colors.brand[700] : palette.bg;
  const foreground = selected ? colors.ink.white : palette.fg;
  const border = selected ? colors.brand[800] : palette.border;

  const content = (
    <View
      style={[
        styles.chip,
        { backgroundColor: background, borderColor: border },
        style,
      ]}
    >
      <Text style={[styles.label, { color: foreground }]}>
        {label}
      </Text>
    </View>
  );

  if (!onPress) return content;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: HIT_SIZE,
        maxWidth: "100%",
        justifyContent: "center",
        transform: [{ scale: pressed ? 0.95 : 1 }],
        opacity: pressed ? 0.9 : 1,
      })}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  label: { fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 17 },
});

export default Chip;
