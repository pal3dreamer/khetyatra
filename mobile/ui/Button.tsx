import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, gradients, radius, spacing, typography, HIT_SIZE } from "../core/theme";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg" | "sm";

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

const SOLID: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.brand[700], fg: colors.ink.white, border: colors.brand[800] },
  secondary: { bg: colors.ink.white, fg: colors.brand[800], border: colors.ink[200] },
  ghost: { bg: "transparent", fg: colors.brand[700], border: "transparent" },
  danger: { bg: colors.danger, fg: colors.ink.white, border: colors.danger },
};

/** Primary and danger carry a diagonal gradient — the app's signature press. */
const GRADIENTS: Partial<Record<ButtonVariant, readonly [string, string]>> = {
  primary: gradients.primary as readonly [string, string],
  danger: gradients.heat as readonly [string, string],
};

const SIZES: Record<ButtonSize, { height: number; px: number; variant: keyof typeof typography }> = {
  sm: { height: 36, px: spacing.md, variant: "captionStrong" },
  md: { height: HIT_SIZE, px: spacing.base, variant: "bodyStrong" },
  lg: { height: 54, px: spacing.lg, variant: "bodyStrong" },
};

/** Light tap feedback; never let a missing haptics bridge break a press. */
function tap() {
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  } catch {
    // Web / test environments have no haptics bridge.
  }
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  style,
  textStyle,
  testID,
  accessibilityLabel,
}: ButtonProps) {
  const palette = SOLID[variant];
  const metrics = SIZES[size];
  const isDisabled = disabled || loading;
  const gradient = GRADIENTS[variant];

  const handlePress = () => {
    if (isDisabled) return;
    tap();
    onPress?.();
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: Math.max(HIT_SIZE, metrics.height),
          paddingVertical: spacing.sm,
          paddingHorizontal: metrics.px,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.97 : 1 }],
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {gradient ? (
        <LinearGradient
          colors={[...gradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
          pointerEvents="none"
        />
      ) : null}
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text
            style={[
              styles.label,
              typography[metrics.variant],
              { color: palette.fg },
              textStyle,
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  gradient: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  fullWidth: { alignSelf: "stretch", width: "100%" },
  content: { flexDirection: "row", alignItems: "center", gap: spacing.sm, maxWidth: "100%" },
  label: { textAlign: "center", flexShrink: 1 },
});

export default Button;
