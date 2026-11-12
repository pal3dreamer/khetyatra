import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius, spacing } from "../core/theme";

/**
 * A shimmering placeholder. Animated with the native driver so it stays on the
 * UI thread (no JS-driven animation on a list of 20 rows).
 */
export function Skeleton({
  width = "100%",
  height = 16,
  style,
  testID,
}: {
  width?: number | `${number}%`;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.skeleton,
        { width: width as any, height, borderRadius: Math.min(radius.sm, height / 2) },
        style,
      ]}
    />
  );
}

export function SkeletonCard({ lines = 3, style }: { lines?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]}>
      <Skeleton height={120} style={styles.media} />
      <Skeleton width="60%" height={18} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? "40%" : "90%"} height={14} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: colors.ink[100] },
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.base,
    gap: spacing.sm,
  },
  media: { borderRadius: radius.md, marginBottom: spacing.xs },
});

export default Skeleton;
