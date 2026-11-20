import React from "react";
import {
  View,
  ViewStyle,
  useColorScheme,
  Pressable,
} from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";

/**
 * SafetyBadge Component — Risk level indicator
 *
 * D14 Principle: Color + word + glyph (never color alone)
 * Accessible, semantic, always paired with text label
 */

type RiskLevel = "safe" | "caution" | "warning" | "danger";

interface SafetyBadgeProps {
  level: RiskLevel;
  label: string;
  size?: "sm" | "md";
  style?: ViewStyle;
  testID?: string;
}

const RISK_CONFIG: Record<RiskLevel, { bg: string; fg: string; icon: string }> = {
  safe: { bg: "#E8F5E9", fg: "#2E7D32", icon: "checkmark-circle" },
  caution: { bg: "#FFF3E0", fg: "#F57C00", icon: "alert-circle" },
  warning: { bg: "#FFE0B2", fg: "#E65100", icon: "warning" },
  danger: { bg: "#FFCDD2", fg: "#C62828", icon: "alert" },
};

export function SafetyBadge({
  level,
  label,
  size = "md",
  style,
  testID,
}: SafetyBadgeProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;
  const config = RISK_CONFIG[level];

  const sizeStyle = {
    sm: { paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xxs },
    md: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs },
  }[size];

  const fontSize = size === "sm" ? 12 : 14;

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: theme.spacing.xs,
          backgroundColor: config.bg,
          borderRadius: theme.radius.pill,
          ...sizeStyle,
          minHeight: theme.HIT_SIZE,
        },
        style,
      ]}
      testID={testID}
      accessible={true}
      accessibilityRole="status"
      accessibilityLabel={`${label} - ${level} risk`}
    >
      <Ionicons
        name={config.icon as any}
        size={size === "sm" ? 14 : 18}
        color={config.fg}
      />
      <Text
        variant={size === "sm" ? "labelSmall" : "label"}
        color={config.fg}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * AlertBanner — Full-width alert/notification
 */

interface AlertBannerProps {
  type: "info" | "success" | "warning" | "error";
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
  onDismiss?: () => void;
  style?: ViewStyle;
}

export function AlertBanner({
  type,
  title,
  message,
  action,
  onDismiss,
  style,
}: AlertBannerProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const typeColors: Record<string, string> = {
    info: colors.info,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
  };

  return (
    <View
      style={[
        {
          backgroundColor: typeColors[type],
          borderRadius: theme.radius.md,
          padding: theme.spacing.md,
          marginBottom: theme.spacing.md,
          gap: theme.spacing.sm,
        },
        style,
      ]}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLabel={`${type}: ${title}. ${message || ""}`}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Text variant="label" color="#FFFFFF" style={{ flex: 1 }}>
          {title}
        </Text>
        {onDismiss && (
          <Pressable onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close" size={18} color="#FFFFFF" />
          </Pressable>
        )}
      </View>

      {message && (
        <Text variant="bodySmall" color="#FFFFFF">
          {message}
        </Text>
      )}

      {action && (
        <Pressable onPress={action.onPress} style={{ marginTop: theme.spacing.xs }}>
          <Text variant="label" color="#FFFFFF" style={{ textDecorationLine: "underline" }}>
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export default SafetyBadge;
