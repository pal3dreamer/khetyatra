import React, { useMemo } from "react";
import {
  View,
  ViewStyle,
  StyleSheet,
  useColorScheme,
  Pressable,
  PressableProps,
  ActivityIndicator,
  Text as RNText,
} from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";

/**
 * Button Component — Thumb-first, accessible, 2026 standard
 *
 * Variants:
 *  - primary: Brand green, high contrast CTA
 *  - secondary: Surface background, for secondary actions
 *  - tertiary: Text-only, low emphasis
 *  - destructive: Red for delete/risky actions
 *
 * Sizes:
 *  - lg: Full height, bottom sheets/modals
 *  - md: Standard inline (48dp minimum touch target)
 *  - sm: Compact inline
 *
 * State:
 *  - loading: Shows spinner, disabled
 *  - disabled: Grayed out, non-interactive
 */

interface ButtonProps extends PressableProps {
  variant?: "primary" | "secondary" | "tertiary" | "destructive";
  size?: "lg" | "md" | "sm";
  loading?: boolean;
  disabled?: boolean;
  children: string;
  style?: ViewStyle;
  testID?: string;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  children,
  style,
  testID,
  ...props
}: ButtonProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const variantStyles = useMemo(() => {
    const variants: Record<string, { bg: string; text: string; pressed: string }> = {
      primary: {
        bg: colors.brandGreen,
        text: "#FFFFFF",
        pressed: colors.brandGreenDark,
      },
      secondary: {
        bg: colors.surface,
        text: colors.text,
        pressed: colors.surfaceVariant,
      },
      tertiary: {
        bg: "transparent",
        text: colors.brandGreen,
        pressed: colors.brandGreenLight,
      },
      destructive: {
        bg: colors.error,
        text: "#FFFFFF",
        pressed: colors.error,
      },
    };
    return variants[variant];
  }, [variant, colors]);

  const sizeStyles = useMemo(() => {
    const sizes: Record<string, { height: number; px: number; fontSize: number }> = {
      lg: { height: 56, px: 24, fontSize: 16 }, // Full-width, modals
      md: { height: 48, px: 16, fontSize: 16 }, // Standard
      sm: { height: 40, px: 12, fontSize: 14 }, // Compact
    };
    return sizes[size];
  }, [size]);

  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      testID={testID}
      style={({ pressed }) => [
        {
          height: sizeStyles.height,
          paddingHorizontal: sizeStyles.px,
          borderRadius: theme.radius.md,
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: theme.spacing.sm,
          backgroundColor: pressed && !isDisabled ? variantStyles.pressed : variantStyles.bg,
          opacity: isDisabled ? 0.5 : 1,
          ...(variant === "tertiary" && {
            borderWidth: 1,
            borderColor: variantStyles.text,
          }),
        },
        style,
      ]}
    >
      {loading && <ActivityIndicator size="small" color={variantStyles.text} />}
      <RNText
        style={{
          fontSize: sizeStyles.fontSize,
          color: variantStyles.text,
          fontWeight: "600",
          letterSpacing: 0.5,
        }}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.3} // Respect accessibility scaling
      >
        {children}
      </RNText>
    </Pressable>
  );
}

export default Button;
