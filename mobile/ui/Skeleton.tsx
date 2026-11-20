import React from "react";
import {
  View,
  ViewStyle,
  useColorScheme,
  Animated,
  Easing,
} from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * Skeleton Component — Shimmer loading placeholders
 * Creates anticipation for content, improves perceived performance
 */

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
  testID?: string;
}

export function Skeleton({
  width = "100%",
  height = 16,
  borderRadius = theme.radius.sm,
  style,
  testID,
}: SkeletonProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const shimmer = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  return (
    <Animated.View
      testID={testID}
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceVariant,
          opacity,
        },
        style,
      ]}
    />
  );
}

/**
 * SkeletonCard — Placeholder for card content
 */

export function SkeletonCard({ style }: { style?: ViewStyle }) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.base,
          marginBottom: theme.spacing.md,
          gap: theme.spacing.md,
          ...theme.elevation.card,
        },
        style,
      ]}
    >
      <Skeleton height={120} borderRadius={theme.radius.md} />
      <Skeleton height={16} width="80%" />
      <Skeleton height={14} width="60%" />
      <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
        <Skeleton height={32} width="30%" borderRadius={theme.radius.pill} />
        <Skeleton height={32} width="30%" borderRadius={theme.radius.pill} />
      </View>
    </View>
  );
}

export default Skeleton;
