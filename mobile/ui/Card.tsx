import React from "react";
import {
  View,
  ViewStyle,
  StyleSheet,
  useColorScheme,
  Pressable,
  PressableProps,
} from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";

/**
 * Card Component — Liquid Glass aesthetic
 *
 * Translucent, layered surfaces with proper contrast.
 * Always supports press state (visual feedback).
 * Used for: listing, content grouping, interactive regions.
 */

interface CardProps extends PressableProps {
  variant?: "default" | "elevated" | "filled";
  children: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}

export function Card({
  variant = "default",
  children,
  onPress,
  style,
  testID,
  ...props
}: CardProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const baseStyle = {
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    overflow: "hidden" as const,
    ...theme.elevation.card,
  };

  const variantStyle = {
    default: { borderWidth: 1, borderColor: colors.border },
    elevated: { ...theme.elevation.sheet },
    filled: { backgroundColor: colors.surfaceVariant },
  };

  const content = (
    <View
      style={[
        baseStyle,
        variantStyle[variant as keyof typeof variantStyle],
        style,
      ]}
      testID={testID}
    >
      {children}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      {...props}
      onPress={onPress}
      style={({ pressed }) => [
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
      ]}
    >
      {content}
    </Pressable>
  );
}

/**
 * Card.Header — Title region
 */
export function CardHeader({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          paddingHorizontal: theme.spacing.base,
          paddingTop: theme.spacing.base,
          paddingBottom: theme.spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Card.Content — Main content region
 */
export function CardContent({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        {
          padding: theme.spacing.base,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Card.Footer — Action region
 */
export function CardFooter({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          paddingHorizontal: theme.spacing.base,
          paddingBottom: theme.spacing.base,
          paddingTop: theme.spacing.sm,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          flexDirection: "row",
          gap: theme.spacing.sm,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export default Card;
