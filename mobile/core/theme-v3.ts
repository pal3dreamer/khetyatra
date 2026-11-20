/**
 * Khetyatra Theme v3 — 2026 Mobile Design Excellence
 *
 * Liquid Glass + Material 3 Expressive + Calm Aesthetic
 *  - Translucent, layered surfaces  (iOS Liquid Glass)
 * - Bold typography hierarchy
 * - Thumb-first navigation
 * - Accessibility-first (5:1+ contrast, large touch targets)
 * - Gesture + haptic feedback
 * - Dark mode as default
 */

export const fonts = {
  /** Bold modern serif for headings — confidence + nature */
  display: "Lora_700Bold",
  displayBold: "Lora_700Bold",
  displaySemi: "Lora_600SemiBold",

  /** Clean geometric sans for body — readability + modern */
  sans: "RobotoFlex_400Regular",
  sansMedium: "RobotoFlex_500Medium",
  sansSemi: "RobotoFlex_600SemiBold",
  sansBold: "RobotoFlex_700Bold",
} as const;

/**
 * Dark mode by default. Translucent surfaces with proper contrast.
 * Light mode inverts selectively (not just darkness → lightness).
 */
export const colors = {
  // Dark theme (default) — calm, sustainable, easy on eyes
  dark: {
    // Primary backgrounds
    bg: "#0F172A", // Deep slate — almost black, slightly blue-tinted
    surface: "#1E293B", // Card/sheet surfaces — lifted layer
    surfaceVariant: "#334155", // Elevated surfaces — stronger lift
    
    // Text
    text: "#F1F5F9", // High contrast white — 6:1+ on bg
    textSecondary: "#CBD5E1", // Secondary — 4.5:1 on surface
    textTertiary: "#94A3B8", // Tertiary — accessible but subordinate

    // Brand — vibrant against dark
    brandGreen: "#10B981", // Fresh emerald — stop/safe, high contrast
    brandGreenDark: "#059669", // Darker variant for pressed
    brandGreenLight: "#6EE7B7", // Light variant for backgrounds

    // Hazard colors — must pop
    hazardRed: "#EF4444", // Red — danger/critical, 4.5:1+ on bg
    hazardAmber: "#F59E0B", // Amber — warning, accessible
    hazardOrange: "#F97316", // Orange — caution, vibrant

    // Semantic
    success: "#10B981", // Green
    warning: "#F59E0B", // Amber
    error: "#EF4444", // Red
    info: "#3B82F6", // Blue

    // Neutral
    border: "#334155", // Dividers, borders
    disabled: "#475569", // Disabled UI
    overlay: "rgba(15, 23, 42, 0.75)", // Semi-transparent overlay

    // Glassmorphism
    glassLight: "rgba(255, 255, 255, 0.10)",
    glassMedium: "rgba(255, 255, 255, 0.15)",
  },

  // Light theme — as override (not derived)
  light: {
    bg: "#FFFFFF",
    surface: "#F8FAFC",
    surfaceVariant: "#F1F5F9",
    
    text: "#0F172A",
    textSecondary: "#475569",
    textTertiary: "#64748B",

    brandGreen: "#059669",
    brandGreenDark: "#047857",
    brandGreenLight: "#D1FAE5",

    hazardRed: "#DC2626",
    hazardAmber: "#D97706",
    hazardOrange: "#EA580C",

    success: "#059669",
    warning: "#D97706",
    error: "#DC2626",
    info: "#2563EB",

    border: "#E2E8F0",
    disabled: "#CBD5E1",
    overlay: "rgba(15, 23, 42, 0.50)",

    glassLight: "rgba(15, 23, 42, 0.06)",
    glassMedium: "rgba(15, 23, 42, 0.10)",
  },
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  giant: 64,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  full: 9999,
} as const;

/**
 * Elevation / Shadows
 * Multiple shadow layers for glassmorphism + depth
 */
export const elevation = {
  /** Subtle card shadow */
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  /** Medium sheet/modal shadow */
  sheet: {
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  /** Floating action shadow */
  float: {
    shadowColor: "#000",
    shadowOpacity: 0.20,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  /** Pressed state (reduced) */
  pressed: {
    shadowColor: "#000",
    shadowOpacity: 0.10,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
};

/**
 * Modern type scale with clear hierarchy
 * All using font families (weights baked in via @expo-google-fonts)
 */
export const typography = {
  // Display — for hero moments
  display: {
    fontSize: 40,
    lineHeight: 48,
    fontFamily: fonts.display,
  },

  // Large heading — screen titles, key sections
  heading1: {
    fontSize: 32,
    lineHeight: 40,
    fontFamily: fonts.displaySemi,
  },

  // Standard heading
  heading2: {
    fontSize: 24,
    lineHeight: 32,
    fontFamily: fonts.displaySemi,
  },

  // Section heading
  heading3: {
    fontSize: 20,
    lineHeight: 28,
    fontFamily: fonts.displaySemi,
  },

  // Body — primary reading
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fonts.sans,
  },

  // Emphasized body
  bodyBold: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fonts.sansSemi,
  },

  // Secondary body — descriptions
  bodySmall: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.sans,
  },

  // Labels — buttons, badges, tabs
  label: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: fonts.sansSemi,
  },

  // Small label — captions, timestamps
  labelSmall: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: fonts.sans,
  },

  // Overline — section dividers, dates
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: fonts.sansBold,
    letterSpacing: 1.0,
  },
};

export const HIT_SIZE = 48; // 48dp minimum touch target (Material Design)

export const theme = {
  colors,
  spacing,
  radius,
  typography,
  elevation,
  fonts,
  HIT_SIZE,
};

export type Theme = typeof theme;
