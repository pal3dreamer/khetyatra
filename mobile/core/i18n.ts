import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * i18n (D10: English is authoritative for v1; Hindi ships before launch).
 *
 * The `en` bundle is the source of truth — every other locale is added
 * beside it, never instead of it, and must carry the same keys. The chosen
 * language persists to AsyncStorage (never a secret) and is restored on
 * launch.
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
  settings: {
    title: "Settings",
    profile: "Edit profile",
    profileHint: "Name and phone number",
    security: "Security",
    securityHint: "Password and sessions",
    language: "Language",
    languageHint: "App language",
    changePassword: "Change password",
    changePasswordHint: "Sent to your email — same flow as forgot password",
    logoutAll: "Sign out of all devices",
    logoutAllHint: "Ends every session, including this one",
    saved: "Saved.",
  },
  gallery: {
    title: "Component gallery",
  },
  offline: {
    title: "Offline",
    subtitle: "Showing your last saved alerts",
    emergency: "Emergency numbers",
    allEmergencies: "112 — police, fire, ambulance",
    stateControlRoom: "136069 / 1800-120-136 — Uttarakhand State Control Room (mountain rescue)",
    womenHelpline: "1073 — women and child helpline",
    farmHost: "Farm host ({{title}})",
    savedAlerts: "Saved alerts",
    areaWide: "Area-wide",
    empty: "No alerts were saved on this device. Reconnect to load the current warnings.",
    lastUpdated: "Last updated {{when}}",
    disclaimer: "Saved alerts may be out of date. Always follow the official IMD advisory.",
    appVersion: "Version {{version}}",
    banner: "You are offline — showing saved data.",
  },
};

const hi = {
  common: {
    appName: "खेतयात्रा",
    retry: "फिर कोशिश करें",
    cancel: "रद्द करें",
    save: "सहेजें",
    continue: "आगे बढ़ें",
    back: "वापस",
    close: "बंद करें",
    loading: "लोड हो रहा है…",
    seeAll: "सभी देखें",
    signIn: "साइन इन",
    signOut: "साइन आउट",
    required: "आवश्यक",
  },
  auth: {
    signInTitle: "वापसी पर स्वागत है",
    signInSubtitle: "अपनी बुकिंग और खतरे की चेतावनियों के लिए साइन इन करें।",
    email: "ईमेल",
    password: "पासवर्ड",
    confirmPassword: "पासवर्ड दोबारा डालें",
    firstName: "पहला नाम",
    lastName: "उपनाम",
    phone: "फ़ोन",
    signIn: "साइन इन",
    signUp: "खाता बनाएँ",
    noAccount: "खेतयात्रा पर नए हैं?",
    haveAccount: "पहले से खाता है?",
    forgotPassword: "पासवर्ड भूल गए?",
    resetPassword: "पासवर्ड रीसेट करें",
    resetSent: "यदि यह ईमेल पंजीकृत है, तो रीसेट लिंक भेज दिया गया है।",
    resetDone: "आपका पासवर्ड बदल दिया गया है। नए पासवर्ड से साइन इन करें।",
    passwordMismatch: "दोनों पासवर्ड मेल नहीं खाते।",
    invalidCredentials: "यह ईमेल और पासवर्ड जोड़ी काम नहीं की।",
    verifying: "आपका ईमेल सत्यापित हो रहा है…",
    verifySuccess: "आपका ईमेल सत्यापित हो गया है। आगे बढ़ने के लिए साइन इन करें।",
    verifyFailed: "यह सत्यापन लिंक अमान्य या समाप्त हो चुका है।",
  },
  errors: {
    network: "सर्वर तक नहीं पहुँच सके। अपना कनेक्शन जाँचकर फिर कोशिश करें।",
    timeout: "अनुरोध का समय समाप्त हो गया। कृपया फिर कोशिश करें।",
    unauthorized: "आपका सत्र समाप्त हो गया है। कृपया फिर से साइन इन करें।",
    forbidden: "आपको इस तक पहुँच की अनुमति नहीं है।",
    notFound: "हमें वह नहीं मिला।",
    unknown: "कुछ गलत हो गया। कृपया फिर कोशिश करें।",
  },
  home: {
    title: "फार्मस्टे खोजें",
    searchPlaceholder: "नाम या जगह से खोजें",
    filters: "फ़िल्टर",
    noResults: "इन फ़िल्टर से कोई फार्मस्टे नहीं मिला।",
  },
  alerts: {
    title: "चेतावनियाँ",
    empty: "आपके इलाके के लिए कोई सक्रिय चेतावनी नहीं।",
    safe: "मैं सुरक्षित हूँ",
  },
  trips: {
    title: "मेरी यात्राएँ",
    empty: "अभी तक कोई बुकिंग नहीं।",
  },
  profile: {
    title: "प्रोफ़ाइल",
    signOut: "साइन आउट",
  },
  settings: {
    title: "सेटिंग्स",
    profile: "प्रोफ़ाइल संपादित करें",
    profileHint: "नाम और फ़ोन नंबर",
    security: "सुरक्षा",
    securityHint: "पासवर्ड और सत्र",
    language: "भाषा",
    languageHint: "ऐप की भाषा",
    changePassword: "पासवर्ड बदलें",
    changePasswordHint: "आपके ईमेल पर भेजा जाता है — भूले पासवर्ड वाला ही फ़्लो",
    logoutAll: "सभी डिवाइस से साइन आउट",
    logoutAllHint: "इस सहित हर सत्र समाप्त करता है",
    saved: "सहेज लिया गया।",
  },
  gallery: {
    title: "कॉम्पोनेंट गैलरी",
  },
  offline: {
    title: "ऑफ़लाइन",
    subtitle: "आपकी सहेजी गई चेतावनियाँ दिखाई जा रही हैं",
    emergency: "आपातकालीन नंबर",
    allEmergencies: "112 — पुलिस, अग्निशमन, एम्बुलेंस",
    stateControlRoom: "136069 / 1800-120-136 — उत्तराखंड स्टेट कंट्रोल रूम (पर्वतीय राहत)",
    womenHelpline: "1073 — महिला एवं बाल हेल्पलाइन",
    farmHost: "खेत मालिक ({{title}})",
    savedAlerts: "सहेजी गई चेतावनियाँ",
    areaWide: "पूरा इलाका",
    empty: "इस डिवाइस पर कोई चेतावनी सहेजी नहीं गई। मौजूदा चेतावनियाँ लोड करने के लिए कनेक्शन बहाल करें।",
    lastUpdated: "अंतिम अपडेट {{when}}",
    disclaimer: "सहेजी गई चेतावनियाँ पुरानी हो सकती हैं। हमेशा आधिकारिक IMD सलाह का पालन करें।",
    appVersion: "संस्करण {{version}}",
    banner: "आप ऑफ़लाइन हैं — सहेजा हुआ डेटा दिखाया जा रहा है।",
  },
};

export const locales = { en, hi } as const;
export type Locale = keyof typeof locales;

const LANGUAGE_KEY = "khetyatra.language";

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    lng: "en",
    fallbackLng: "en",
    resources: {
      en: { translation: en },
      hi: { translation: hi },
    },
    interpolation: { escapeValue: false },
    returnNull: false,
  });

  // Restore the saved language (best-effort — English is the fallback).
  void AsyncStorage.getItem(LANGUAGE_KEY)
    .then((lang) => {
      if (lang && lang !== i18n.language && locales[lang as Locale]) {
        void i18n.changeLanguage(lang as Locale);
      }
    })
    .catch(() => {});
}

/** Switch the app language and persist the choice. */
export async function setLanguage(lang: Locale): Promise<void> {
  await i18n.changeLanguage(lang);
  await AsyncStorage.setItem(LANGUAGE_KEY, lang).catch(() => {});
}

export default i18n;
