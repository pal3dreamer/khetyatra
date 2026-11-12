import i18n from "i18next";
import { initReactI18next } from "react-i18next";

/**
 * i18n scaffolding (D10: English is authoritative for v1; Hindi ships before
 * launch). The `en` bundle is the source of truth — every other locale is
 * added beside it, never instead of it.
 */
const en = {
  common: {
    appName: "Khetyatra",
    retry: "Try again",
    cancel: "Cancel",
    save: "Save",
    continue: "Continue",
    back: "Back",
    close: "Close",
    loading: "Loading…",
    seeAll: "See all",
    signIn: "Sign in",
    signOut: "Sign out",
    required: "Required",
  },
  auth: {
    signInTitle: "Welcome back",
    signInSubtitle: "Sign in to manage your stays and hazard alerts.",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    firstName: "First name",
    lastName: "Last name",
    phone: "Phone",
    signIn: "Sign in",
    signUp: "Create account",
    noAccount: "New to Khetyatra?",
    haveAccount: "Already have an account?",
    forgotPassword: "Forgot your password?",
    resetPassword: "Reset password",
    resetSent: "If that email is registered, a reset link is on its way.",
    resetDone: "Your password has been updated. Sign in with it.",
    passwordMismatch: "The two passwords do not match.",
    invalidCredentials: "That email and password combination did not work.",
    verifying: "Verifying your email…",
    verifySuccess: "Your email is verified. Sign in to continue.",
    verifyFailed: "That verification link is invalid or has expired.",
  },
  errors: {
    network: "Could not reach the server. Check your connection and try again.",
    timeout: "The request timed out. Please try again.",
    unauthorized: "Your session has expired. Please sign in again.",
    forbidden: "You do not have access to that.",
    notFound: "We could not find that.",
    unknown: "Something went wrong. Please try again.",
  },
  home: {
    title: "Explore farmstays",
    searchPlaceholder: "Search by name or place",
    filters: "Filters",
    noResults: "No farmstays match those filters.",
  },
  alerts: {
    title: "Alerts",
    empty: "No active alerts for your area.",
    safe: "I'm Safe",
  },
  trips: {
    title: "My trips",
    empty: "You have no bookings yet.",
  },
  profile: {
    title: "Profile",
    signOut: "Sign out",
  },
  gallery: {
    title: "Component gallery",
  },
};

export const locales = { en } as const;

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    lng: "en",
    fallbackLng: "en",
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

export default i18n;
