import React from "react";
import { View, ViewStyle, useColorScheme, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * EmptyState Component — Friendly, actionable empty screens
 *
 * Used when:
 *  - No farms found
 *  - No alerts
 *  - No history
 *  - Connection lost
 *
 * Always includes icon + title + description + CTA
 */

interface EmptyStateProps {
  icon?: string; // Ionicons name
  title: string;
  description: string;
  action?: { label: string; onPress: () => void };
  style?: ViewStyle;
  testID?: string;
}

export function EmptyState({
  icon = "search",
  title,
  description,
  action,
  style,
  testID,
}: EmptyStateProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: theme.spacing.base,
          paddingVertical: theme.spacing.xxxl,
          gap: theme.spacing.lg,
        },
        style,
      ]}
      testID={testID}
      accessible={true}
      accessibilityRole="header"
      accessibilityLabel={title}
    >
      {/* Icon */}
      <View
        style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: colors.surfaceVariant,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Ionicons name={icon as any} size={40} color={colors.brandGreen} />
      </View>

      {/* Content */}
      <View style={{ alignItems: "center", gap: theme.spacing.md }}>
        <Text variant="heading2" color={colors.text}>
          {title}
        </Text>

        <Text
          variant="body"
          color={colors.textSecondary}
          style={{ textAlign: "center", lineHeight: 22 }}
        >
          {description}
        </Text>
      </View>

      {/* Action */}
      {action && (
        <Pressable
          onPress={action.onPress}
          style={({ pressed }) => [
            {
              marginTop: theme.spacing.md,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
              backgroundColor: colors.brandGreen,
              borderRadius: theme.radius.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text variant="label" color="#FFFFFF">
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export default EmptyState;
