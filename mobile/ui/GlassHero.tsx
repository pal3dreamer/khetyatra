import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gradients, radius, spacing, typography } from "@/core/theme";

type HeroProps = {
  title: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  children?: React.ReactNode;
};

export function GlassHero({ title, subtitle, icon, children }: HeroProps) {
  return (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View pointerEvents="none" style={[styles.orbit, styles.outer]} />
      <View pointerEvents="none" style={[styles.orbit, styles.inner]} />
      <View style={styles.icon} accessible={false} importantForAccessibility="no-hide-descendants">
        <Ionicons name={icon} size={24} color={colors.ink.white} />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xxl, padding: spacing.lg, gap: spacing.sm, overflow: "hidden" },
  orbit: {
    position: "absolute",
    borderColor: colors.glass.highlight,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  outer: { width: 270, height: 270, top: -142, end: -72 },
  inner: { width: 218, height: 218, top: -118, end: -46 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glass.highlight,
    marginBottom: spacing.xs,
  },
  title: { ...typography.display, color: colors.ink.white },
  subtitle: { ...typography.body, color: colors.glass.onDark },
});
