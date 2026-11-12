/**
 * Jest config for the mobile app (jest-expo preset).
 *
 * The shared package carries the domain-logic tests; this suite covers the
 * app's own units: the API client, the deep-link parser and the auth flow.
 */
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|@tanstack/.*|zustand)",
  ],
  collectCoverageFrom: ["core/**/*.{ts,tsx}", "ui/**/*.{ts,tsx}", "features/**/*.{ts,tsx}"],
  testPathIgnorePatterns: ["/node_modules/", "/dist/", "/.expo/"],
};
