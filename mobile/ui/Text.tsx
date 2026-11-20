import React from "react";
import { Text as RNText, StyleSheet, useColorScheme } from "react-native";
import { theme } from "../core/theme-v3";

type TextVariant = keyof typeof theme.typography;

export interface TextProps {
  variant?: TextVariant;
  children: React.ReactNode;
  color?: string;
  style?: any;
  numberOfLines?: number;
  testID?: string;
}

/**
 * Text Component — Semantic typography with accessibility
 *
 * Variants:
 *  - display, heading1, heading2, heading3 — structural
 *  - body, bodyBold, bodySmall — reading text
 *  - label, labelSmall, overline — metadata
 *
 * Color defaults to text color from theme; override with `color` prop.
 */
export function Text({
  variant = "body",
  children,
  color,
  style,
  numberOfLines,
  testID,
}: TextProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const textColor = color || colors.text;

  return (
    <RNText
      numberOfLines={numberOfLines}
      style={[
        {
          ...theme.typography[variant],
          color: textColor,
        },
        style,
      ]}
      allowFontScaling={true}
      maxFontSizeMultiplier={1.3} // Accessibility: cap scaling to 130%
      testID={testID}
    >
      {children}
    </RNText>
  );
}

export default Text;
