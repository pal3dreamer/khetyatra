import type { ExpoConfig, ConfigContext } from "expo/config";

/**
 * Khetyatra mobile app configuration.
 *
 * Environment variables (see `.env.example`):
 *   EXPO_PUBLIC_API_URL   — backend base URL, e.g. http://192.168.1.10:5000/api
 *   EXPO_PUBLIC_EAS_PROJECT_ID — EAS project id (set by `eas init`)
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Khetyatra",
  slug: "khetyatra-mobile",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  scheme: "khetyatra",
  userInterfaceStyle: "light",
  assetBundlePatterns: ["**/*"],
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.khetyatra.app",
    infoPlist: {
      NSPhotoLibraryUsageDescription:
        "Khetyatra needs photo access so you can attach evidence to a hazard report.",
      NSCameraUsageDescription:
        "Khetyatra uses the camera to capture photo evidence of ground conditions.",
      NSLocationWhenInUseUsageDescription:
        "Khetyatra uses your location to show nearby farmstays and to verify hazard reports you file.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: "com.khetyatra.app",
    adaptiveIcon: {
      backgroundColor: "#0F5132",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    permissions: [
      "android.permission.CAMERA",
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.READ_MEDIA_IMAGES",
    ],
  },
  web: {
    favicon: "./assets/favicon.png",
    bundler: "metro",
    output: "static",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-font",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#0F5132",
        image: "./assets/splash-icon.png",
        imageWidth: 200,
      },
    ],
    [
      "expo-build-properties",
      {
        android: { usesCleartextTraffic: true },
        ios: { infoPlist: { NSAppTransportSecurity: { NSAllowsLocalNetworking: true } } },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: {
      projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? "",
    },
  },
});
