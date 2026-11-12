import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius, spacing, typography } from "../core/theme";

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

export function Chip({ label, selected = false, onPress, tone = "neutral", style, testID }: ChipProps) {
  const palette = TONES[tone];
  const background = selected ? colors.brand[700] : palette.bg;
  const foreground = selected ? colors.ink.white : palette.fg;
  const border = selected ? colors.brand[700] : palette.border;

  const content = (
    <View
      style={[
        styles.chip,
        { backgroundColor: background, borderColor: border },
        style,
      ]}
    >
      <Text style={[styles.label, { color: foreground }]} numberOfLines={1}>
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
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    alignSelf: "flex-start",
  },
  label: { ...typography.caption },
});

export default Chip;
