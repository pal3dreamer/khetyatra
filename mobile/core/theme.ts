/**
 * Khetyatra's tonal surfaces and type scale.
 *
 * Cool mineral surfaces and deep teal give photography room to breathe.
 * Risk colors are reserved for meaningful advisories.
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
    50: "#EAF6F2",
    100: "#D2ECE4",
    200: "#AFDCD0",
    300: "#83C5B7",
    400: "#51A897",
    500: "#288877",
    600: "#146D60",
    700: "#0D5C51",
    800: "#114740",
    900: "#112E2D",
  },
  // Mineral neutrals.
  ink: {
    900: "#142726",
    700: "#384F4D",
    500: "#526966",
    300: "#AFBFBD",
    200: "#D7E4E2",
    100: "#E6EFEE",
    50: "#F3F8F7",
    white: "#FFFFFF",
  },
  glass: {
    panel: "rgba(255,255,255,0.84)",
    highlight: "rgba(255,255,255,0.20)",
    onPhoto: "rgba(12,35,35,0.86)",
    onDark: "#E1F2EF",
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
    yellow: "#8B4900",
    yellowBg: "#FCF3DF",
    orange: "#A73B13",
    orangeBg: "#FCEDE2",
    red: "#C62F24",
    redBg: "#FBEAE7",
  },
  // Semantic
  danger: "#C62F24",
  dangerBg: "#FBEAE7",
  warning: "#8B4900",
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
  primary: ["#146D60", "#114740"] as const,
  /** Dark heroes: warning detail, image fallbacks, avatars. */
  hero: ["#226E67", "#112E2D"] as const,
  /** Warm heat — critical severity moments. */
  heat: ["#AD3934", "#802321"] as const,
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
  display: { fontSize: 34, lineHeight: 40, fontFamily: fonts.sansBold },
  title: { fontSize: 25, lineHeight: 31, fontFamily: fonts.sansSemi },
  heading: { fontSize: 20, lineHeight: 26, fontFamily: fonts.sansSemi },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fonts.sans },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontFamily: fonts.sansSemi },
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
export const HIT_SIZE = 48;

export const theme = { colors, spacing, radius, typography, elevation, fonts, gradients, HIT_SIZE };
export type Theme = typeof theme;
