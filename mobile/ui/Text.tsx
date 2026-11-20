import React, { ReactNode } from "react";
import { Text as RNText, type StyleProp, type TextStyle } from "react-native";
import { theme } from "../core/theme";

type Typography = keyof typeof theme.typography;

interface TextProps {
  children: ReactNode;
  variant?: Typography;
  color?: string;
  weight?: "400" | "500" | "600" | "700" | "900";
  align?: "left" | "center" | "right" | "justify";
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  testID?: string;
  selectable?: boolean;
}

/**
 * Text — theme-aware typography component
 *
 * Automatically applies:
 *  - Font family (Fraunces for display/heading, Outfit for body)
 *  - Size + line height
 *  - Color (ink-900 by default)
 *
 * Supports overrides: color, weight, alignment
 */
export function Text({
  children,
  variant = "body",
  color = theme.colors.ink[900],
  weight,
  align,
  numberOfLines,
  style,
  testID,
  selectable,
}: TextProps) {
  const baseStyle = theme.typography[variant];

  // Map weight to font family if provided
  let fontFamily = baseStyle.fontFamily;
  if (weight === "900" && fontFamily === theme.fonts.serif) {
    fontFamily = theme.fonts.serifBlack;
  } else if (weight === "600" && fontFamily === theme.fonts.sans) {
    fontFamily = theme.fonts.sansSemi;
  } else if (weight === "700" && fontFamily === theme.fonts.sans) {
    fontFamily = theme.fonts.sansBold;
  }

  return (
    <RNText
      numberOfLines={numberOfLines}
      testID={testID}
      selectable={selectable}
      style={[
        {
          fontSize: baseStyle.fontSize,
          lineHeight: baseStyle.lineHeight,
          fontFamily,
          color,
          letterSpacing: baseStyle.letterSpacing,
          textTransform: baseStyle.textTransform,
          textAlign: align,
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}

export default Text;
