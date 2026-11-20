/**
 * Unified theme system - backward compatible with existing code
 * "Sunlit Fields" — warm editorial agrarian identity
 */

export const colors = {
  // Brand — deep botanical greens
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
  // Warm neutrals — limewashed paper canvas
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
  // Accents — marigold and chili
  accent: {
    marigold: "#F2A93B",
    saffron: "#E8890C",
    chili: "#D6482B",
    sky: "#2E7DD1",
  },
  // Risk levels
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
};

export const gradients = {
  primary: ["#22915E", "#0E4A31"] as const,
  hero: ["#155E3B", "#0A3524"] as const,
  heat: ["#E8722C", "#C62F24"] as const,
  scrim: ["rgba(10, 20, 14, 0)", "rgba(10, 20, 14, 0.78)"] as const,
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
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 34,
  pill: 999,
};

export const fonts = {
  serif: "Fraunces_700Bold",
  serifBlack: "Fraunces_900Black",
  serifSemi: "Fraunces_600SemiBold",
  sans: "Outfit_400Regular",
  sansMedium: "Outfit_500Medium",
  sansSemi: "Outfit_600SemiBold",
  sansBold: "Outfit_700Bold",
} as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontFamily: fonts.serif },
  title: { fontSize: 24, lineHeight: 30, fontFamily: fonts.serif },
  heading: { fontSize: 19, lineHeight: 25, fontFamily: fonts.serif },
  heading2: { fontSize: 18, lineHeight: 24, fontFamily: fonts.serifSemi },
  heading3: { fontSize: 16, lineHeight: 22, fontFamily: fonts.serifSemi },
  body: { fontSize: 15, lineHeight: 23, fontFamily: fonts.sans },
  bodyBold: { fontSize: 15, lineHeight: 23, fontFamily: fonts.sansSemi },
  bodyStrong: { fontSize: 15, lineHeight: 23, fontFamily: fonts.sansSemi },
  bodySmall: { fontSize: 13, lineHeight: 20, fontFamily: fonts.sans },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fonts.sans },
  captionStrong: { fontSize: 13, lineHeight: 18, fontFamily: fonts.sansSemi },
  label: { fontSize: 13, lineHeight: 18, fontFamily: fonts.sansSemi },
  labelSmall: { fontSize: 11, lineHeight: 16, fontFamily: fonts.sans },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: fonts.sansBold,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
  },
};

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
  float: {
    shadowColor: "#2A2416",
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
    elevation: 16,
  },
};

export const HIT_SIZE = 44;

export const theme = { colors, spacing, radius, typography, elevation, fonts, gradients, HIT_SIZE };
export type Theme = typeof theme;
