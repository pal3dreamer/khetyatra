import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius, spacing, elevation } from "../core/theme";

/**
 * A shimmering placeholder. A native-driver opacity sweep keeps the shimmer on
 * the UI thread (no JS-driven animation on a list of 20 rows).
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
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.skeleton,
        { width: width as any, height, borderRadius: Math.min(radius.md, height / 2), opacity: pulse },
        style,
      ]}
    />
  );
}

export function SkeletonCard({ lines = 3, style }: { lines?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]}>
      <Skeleton height={150} style={styles.media} />
      <Skeleton width="65%" height={20} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? "40%" : "90%"} height={14} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: "#EFE8D9" },
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.base,
    gap: spacing.sm,
    ...elevation.card,
  },
  media: { borderRadius: radius.md, marginBottom: spacing.xs, marginHorizontal: -4 },
});

export default Skeleton;
