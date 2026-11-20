import React from "react";
import { View, ViewStyle, useColorScheme, Pressable, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { theme } from "../core/theme";
import { Text } from "./Text";
import { Card } from "./Card";

/**
 * RiskCard — Visual representation of farm hazard/risk level
 *
 * Shows:
 *  - Farm image (hero)
 *  - Risk badge (color-coded: green/yellow/orange/red)
 *  - Farm name + location
 *  - Distance (if near enabled)
 *  - CTA: book/explore
 */

export type RiskLevel = "safe" | "caution" | "warning" | "danger";

interface RiskCardProps {
  farmName: string;
  location?: string;
  distance?: string;
  imageUrl?: string;
  riskLevel: RiskLevel;
  riskLabel: string;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
}

const RISK_CONFIG: Record<RiskLevel, { color: string; bg: string; icon: string }> = {
  safe: { color: theme.colors.risk.green, bg: theme.colors.risk.greenBg, icon: "checkmark-circle" },
  caution: { color: theme.colors.risk.yellow, bg: theme.colors.risk.yellowBg, icon: "alert-circle" },
  warning: { color: theme.colors.risk.orange, bg: theme.colors.risk.orangeBg, icon: "warning" },
  danger: { color: theme.colors.risk.red, bg: theme.colors.risk.redBg, icon: "alert" },
};

export function RiskCard({
  farmName,
  location,
  distance,
  imageUrl,
  riskLevel,
  riskLabel,
  onPress,
  style,
  testID,
}: RiskCardProps) {
  const isDark = useColorScheme() === "dark";
  const config = RISK_CONFIG[riskLevel];

  return (
    <Card
      onPress={onPress}
      variant="default"
      style={[{ marginBottom: theme.spacing.md, overflow: "hidden" }, style]}
      testID={testID}
    >
      {/* Hero Image with Scrim */}
      <View style={{ position: "relative", height: 180, overflow: "hidden" }}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{ width: "100%", height: "100%", backgroundColor: theme.colors.ink[100] }}
          />
        ) : (
          <View
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: theme.colors.ink[50],
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Ionicons name="image" size={48} color={theme.colors.ink[300]} />
          </View>
        )}

        {/* Scrim Gradient */}
        <LinearGradient
          colors={theme.gradients.scrim}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "50%",
          }}
        />

        {/* Risk Badge — Top Right */}
        <View
          style={{
            position: "absolute",
            top: theme.spacing.md,
            right: theme.spacing.md,
            backgroundColor: config.bg,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs,
            flexDirection: "row",
            alignItems: "center",
            gap: theme.spacing.xs,
            ...theme.elevation.card,
          }}
        >
          <Ionicons name={config.icon as any} size={14} color={config.color} />
          <Text variant="captionStrong" color={config.color}>
            {riskLabel}
          </Text>
        </View>

        {/* Farm Name — Bottom Left */}
        <View
          style={{
            position: "absolute",
            bottom: theme.spacing.md,
            left: theme.spacing.md,
            right: theme.spacing.lg,
          }}
        >
          <Text
            variant="heading"
            color={theme.colors.ink.white}
            numberOfLines={2}
          >
            {farmName}
          </Text>
        </View>
      </View>

      {/* Content Area */}
      <View style={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        {/* Location + Distance */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          {location && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: theme.spacing.xs, flex: 1 }}>
              <Ionicons name="location" size={14} color={theme.colors.ink[500]} />
              <Text
                variant="caption"
                color={theme.colors.ink[700]}
                numberOfLines={1}
              >
                {location}
              </Text>
            </View>
          )}
          {distance && (
            <Text variant="captionStrong" color={theme.colors.brand[600]}>
              {distance}
            </Text>
          )}
        </View>

        {/* CTA */}
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [
            {
              marginTop: theme.spacing.sm,
              paddingVertical: theme.spacing.md,
              paddingHorizontal: theme.spacing.md,
              backgroundColor: theme.colors.brand[600],
              borderRadius: theme.radius.md,
              justifyContent: "center",
              alignItems: "center",
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text variant="captionStrong" color={theme.colors.ink.white}>
            View Details
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}

export default RiskCard;
