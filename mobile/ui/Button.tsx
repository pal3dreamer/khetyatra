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
import { colors, radius, spacing, typography, HIT_SIZE } from "../core/theme";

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

const PALETTE: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.brand[700], fg: colors.ink.white, border: colors.brand[700] },
  secondary: { bg: colors.ink.white, fg: colors.brand[800], border: colors.brand[300] },
  ghost: { bg: "transparent", fg: colors.brand[700], border: "transparent" },
  danger: { bg: colors.danger, fg: colors.ink.white, border: colors.danger },
};

const SIZES: Record<ButtonSize, { height: number; px: number; variant: keyof typeof typography }> = {
  sm: { height: 36, px: spacing.md, variant: "captionStrong" },
  md: { height: HIT_SIZE, px: spacing.base, variant: "bodyStrong" },
  lg: { height: 52, px: spacing.lg, variant: "bodyStrong" },
};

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
  const palette = PALETTE[variant];
  const metrics = SIZES[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        {
          height: metrics.height,
          paddingHorizontal: metrics.px,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[styles.label, typography[metrics.variant], { color: palette.fg }, textStyle]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fullWidth: { alignSelf: "stretch", width: "100%" },
  content: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  label: { textAlign: "center" },
});

export default Button;
