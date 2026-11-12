/**
 * The app's design tokens.
 *
 * One source of truth for colour, spacing, radius and type so the mobile app
 * looks like the same product as the web app — and so a "brand green" change
 * happens in one file. Every token here has a matching value in the web
 * app's Tailwind theme (frontend/src/app/globals.css).
 */

export const colors = {
  // Brand — a deep agronomy green, the same family as the web header.
  brand: {
    50: "#ECFDF3",
    100: "#D1FADF",
    200: "#A6F4C5",
    300: "#6CE9A6",
    400: "#32D583",
    500: "#12B76A",
    600: "#039855",
    700: "#027A48",
    800: "#05603A",
    900: "#0F5132",
  },
  // Neutrals
  ink: {
    900: "#0C111D",
    700: "#344054",
    500: "#667085",
    300: "#D0D5DD",
    200: "#E4E7EC",
    100: "#F2F4F7",
    50: "#F9FAFB",
    white: "#FFFFFF",
  },
  // Risk levels — D14: colour is never the only signal, always paired with a word.
  risk: {
    green: "#039855",
    greenBg: "#ECFDF3",
    yellow: "#DC6803",
    yellowBg: "#FFFAEB",
    orange: "#E04F16",
    orangeBg: "#FFF4ED",
    red: "#D92D20",
    redBg: "#FEF3F2",
  },
  // Semantic
  danger: "#D92D20",
  dangerBg: "#FEF3F2",
  warning: "#DC6803",
  warningBg: "#FFFAEB",
  success: "#039855",
  successBg: "#ECFDF3",
  info: "#1570EF",
  infoBg: "#EFF8FF",
  overlay: "rgba(12, 17, 29, 0.55)",
} as const;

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
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: "700" as const },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "700" as const },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: "600" as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "400" as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: "600" as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "400" as const },
  captionStrong: { fontSize: 13, lineHeight: 18, fontWeight: "600" as const },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: "700" as const, letterSpacing: 0.8 },
} as const;

export const elevation = {
  card: {
    shadowColor: colors.ink[900],
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: colors.ink[900],
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;

/** Minimum touch target — 44pt is the iOS HIG / Material minimum. */
export const HIT_SIZE = 44;

export const theme = { colors, spacing, radius, typography, elevation, HIT_SIZE };
export type Theme = typeof theme;
