import React from "react";
import { View, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * OfflineBanner — Sticky notification when offline
 */

export function OfflineBanner() {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={{
        backgroundColor: colors.warning,
        padding: theme.spacing.md,
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacing.sm,
      }}
      accessible={true}
      accessibilityRole="status"
      accessibilityLabel="You are currently offline"
    >
      <Ionicons name="wifi-off" size={18} color="#FFFFFF" />
      <Text variant="label" color="#FFFFFF">
        You're offline. Changes will sync when online.
      </Text>
    </View>
  );
}

export default OfflineBanner;
