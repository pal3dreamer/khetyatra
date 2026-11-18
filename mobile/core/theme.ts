/**
 * The app's design tokens — "Sunlit Fields".
 *
 * A warm, editorial agrarian identity: limewashed-paper canvas, deep
 * botanical greens, marigold accents, and Fraunces (display serif) over
 * Outfit (geometric sans). One source of truth for colour, spacing, radius
 * and type so a token change reskins the whole app.
 */

/** Font families loaded in app/_layout.tsx (see fonts map for the weights). */
export const fonts = {
  /** Display serif — headings, prices, numbers that matter. */
  serif: "Fraunces_700Bold",
  serifBlack: "Fraunces_900Black",
  serifSemi: "Fraunces_600SemiBold",
  /** Geometric sans — body, labels, captions. */
  sans: "Outfit_400Regular",
  sansMedium: "Outfit_500Medium",
  sansSemi: "Outfit_600SemiBold",
  sansBold: "Outfit_700Bold",
} as const;

export const colors = {
  // Brand — deep botanical greens, darker and richer than the web header.
  brand: {
    50: "#ECF6EF",
    100: "#D4EBDD",
    200: "#A9D8BC",
    300: "#74BF97",
    400: "#43A475",
    500: "#248A5B",
    600: "#18714A",
    700: "#125A3B",
    800: "#0E4730",
    900: "#0A3524",
  },
  // Warm neutrals — the canvas is limewashed paper, never cold gray.
  ink: {
    900: "#191B15",
    700: "#3F4439",
    500: "#71766A",
    300: "#D6D0C0",
    200: "#E7E0CF",
    100: "#F1EBDD",
    50: "#FAF6EC",
    white: "#FFFFFF",
  },
  // Accents — marigold fields and chili heat.
  accent: {
    marigold: "#F2A93B",
    saffron: "#E8890C",
    chili: "#D6482B",
    sky: "#2E7DD1",
  },
  // Risk levels — D14: colour is never the only signal, always paired with a word.
  risk: {
    green: "#18714A",
    greenBg: "#E7F4EB",
    yellow: "#C26A00",
    yellowBg: "#FCF3DF",
    orange: "#D9541F",
    orangeBg: "#FCEDE2",
    red: "#C62F24",
    redBg: "#FBEAE7",
  },
  // Semantic
  danger: "#C62F24",
  dangerBg: "#FBEAE7",
  warning: "#C26A00",
  warningBg: "#FCF3DF",
  success: "#18714A",
  successBg: "#E7F4EB",
  info: "#1F6FD0",
  infoBg: "#E9F1FC",
  overlay: "rgba(16, 20, 14, 0.58)",
} as const;

/** Signature gradients — heroes, primary buttons, monogram fallbacks. */
export const gradients = {
  /** Primary buttons and floating actions. */
  primary: ["#22915E", "#0E4A31"] as const,
  /** Dark heroes: warning detail, image fallbacks, avatars. */
  hero: ["#155E3B", "#0A3524"] as const,
  /** Warm heat — critical severity moments. */
  heat: ["#E8722C", "#C62F24"] as const,
  /** Image scrim: transparent → deep shade for text over photos. */
  scrim: ["rgba(10, 20, 14, 0)", "rgba(10, 20, 14, 0.78)"] as const,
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
  sm: 8,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 34,
  pill: 999,
} as const;

/**
 * Type scale. Headings are Fraunces (warm, editorial); everything read as
 * prose or UI chrome is Outfit. Weight lives in the family name, so no
 * `fontWeight` — RN cannot resolve weights for @expo-google-fonts families.
 */
export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontFamily: fonts.serif },
  title: { fontSize: 24, lineHeight: 30, fontFamily: fonts.serif },
  heading: { fontSize: 19, lineHeight: 25, fontFamily: fonts.serif },
  body: { fontSize: 15, lineHeight: 23, fontFamily: fonts.sans },
  bodyStrong: { fontSize: 15, lineHeight: 23, fontFamily: fonts.sansSemi },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fonts.sans },
  captionStrong: { fontSize: 13, lineHeight: 18, fontFamily: fonts.sansSemi },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: fonts.sansBold,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
  },
} as const;

export const elevation = {
  card: {
    shadowColor: "#2A2416",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  raised: {
    shadowColor: "#2A2416",
    shadowOpacity: 0.16,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  /** Bars that float above content (tab bar, sticky footers). */
  float: {
    shadowColor: "#2A2416",
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
    elevation: 16,
  },
} as const;

/** Minimum touch target — 44pt is the iOS HIG / Material minimum. */
export const HIT_SIZE = 44;

export const theme = { colors, spacing, radius, typography, elevation, fonts, gradients, HIT_SIZE };
export type Theme = typeof theme;
