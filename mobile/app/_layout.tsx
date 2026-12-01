import React, { useEffect } from "react";
import { Stack, useRootNavigationState, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useQuery } from "@tanstack/react-query";

import "@/core/i18n";
import { QueryProvider, queryClient } from "@/core/query-client";
import { wireApiToAuth, authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { getInitialLink, listenToDeepLinks, resolveIncomingLink } from "@/core/deep-links";
import {
  configurePushHandler,
  ensureAndroidChannel,
  ensureNotificationCategories,
  IM_SAFE_ACTION,
  onNotificationReceived,
  onNotificationOpened,
  syncDeviceRegistration,
  setBadgeCount,
} from "@/features/push/push-client";
import { notificationService, warningService } from "@/features/alerts/service";
import { ToastProvider, useToast } from "@/ui/Toast";
import { ErrorBoundary } from "@/ui/ErrorBoundary";
import { OfflineBanner } from "@/ui/OfflineBanner";
import { colors, fonts } from "@/core/theme";
import { GUEST_MODE } from "@/core/guest-mode";
import { useFonts, Fraunces_600SemiBold, Fraunces_700Bold, Fraunces_900Black } from "@expo-google-fonts/fraunces";
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from "@expo-google-fonts/outfit";

/** Routes that require a signed-in user. */
const PROTECTED = ["/trips", "/profile", "/alerts", "/host", "/admin", "/settings"];
/** Routes only a signed-out user may see. */
const AUTH_ROUTES = ["/auth/login", "/auth/register", "/auth/verify", "/auth/forgot-password", "/auth/reset-password"];

/** The lowest role that may open a path (docs/mobile/03 §2.6–2.7). */
function roleAllows(role: string, path: string): boolean {
  if (path.startsWith("/admin")) return role === "admin";
  if (path.startsWith("/host")) return role === "host" || role === "admin";
  return true;
}

export default function RootLayout() {
  const { t } = useTranslation();
  const hydrated = useAuthStore((s) => s.hydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const role = useAuthStore((s) => s.user?.user_type) ?? "guest";
  const hydrate = useAuthStore((s) => s.hydrate);
  const segments = useSegments();
  const router = useRouter();
  const navigationReady = !!useRootNavigationState()?.key;

  // Fraunces + Outfit gate the first paint so headings never flash in the
  // system font. A failed load still renders the app (fallback fonts).
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    Fraunces_900Black,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  // Wire the API client to the store once, then hydrate the session.
  useEffect(() => {
    wireApiToAuth();
    if (GUEST_MODE) {
      void useAuthStore.getState().clear().then(() => {
        useAuthStore.setState({ hydrated: true });
      });
    } else {
      void hydrate();
    }
  }, [hydrate]);

  // Pull the profile on cold start so the tab bar shows the right role.
  useEffect(() => {
    if (hydrated && accessToken) {
      void authService.me().catch(() => undefined);
    }
  }, [hydrated, accessToken]);

  // Auth guard — runs once per session change, after hydration.
  useEffect(() => {
    if (!hydrated || !navigationReady || GUEST_MODE) return;

    const first = segments[0] ?? "";
    const path = `/${segments.join("/")}`;
    const isAuthRoute = AUTH_ROUTES.includes(path);

    if (!accessToken && !isAuthRoute) {
      router.replace("/auth/login");
      return;
    }
    if (accessToken && isAuthRoute && first === "auth" && path !== "/auth/login") {
      router.replace("/");
    }
  }, [hydrated, navigationReady, accessToken, segments, router]);

  // Role guard — runs on every navigation, so a guest deep-linking straight
  // to /admin (or a guest to /host) is redirected instead of seeing it.
  // Signed out → login with a redirect back; signed in → home.
  useEffect(() => {
    if (!hydrated || !navigationReady) return;
    const path = `/${segments.join("/")}`;
    if (GUEST_MODE) {
      if (segments[0] === "auth" || path.startsWith("/settings/profile") || path.startsWith("/settings/security") || !roleAllows("guest", path)) {
        router.replace("/");
      }
      return;
    }
    if (roleAllows(role, path)) return;
    if (!accessToken) {
      router.replace(`/auth/login?redirect=${encodeURIComponent(path)}` as any);
    } else {
      router.replace("/");
    }
  }, [hydrated, navigationReady, accessToken, role, segments, router]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <ToastProvider>
            <ErrorBoundary reset={() => queryClient.clear()}>
              <StatusBar style="dark" />
              <OfflineBanner />
              <PushBridge />
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: colors.ink.white },
                  headerTitleStyle: { color: colors.ink[900], fontFamily: fonts.serif, fontSize: 19 },
                  headerTintColor: colors.brand[700],
                  contentStyle: { backgroundColor: colors.ink[50] },
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="auth" options={{ headerShown: false }} />
                <Stack.Screen name="farm/[slug]/index" options={{ title: t("farm.detailsTitle") }} />
                <Stack.Screen name="farm/[slug]/dates" options={{ title: t("dates.title") }} />
                <Stack.Screen name="alerts/warning/[code]" options={{ title: t("alerts.warningTitle") }} />
                <Stack.Screen name="dev/gallery" options={{ title: "Component gallery" }} />
              </Stack>
            </ErrorBoundary>
          </ToastProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Push + deep-link bridge.
 *
 * Lives inside the toast provider so a foreground notification can show an
 * in-app toast (F6.2) and the "I'm Safe" action can confirm itself (F6.4).
 * Owns: OS configuration, device registration, warm + cold-start links, the
 * action-button ack, and the app-icon badge.
 */
function PushBridge() {
  const router = useRouter();
  const toast = useToast();
  const { t } = useTranslation();
  const hydrated = useAuthStore((s) => s.hydrated);
  const accessToken = useAuthStore((s) => s.accessToken);

  const unread = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationService.unreadCount(),
    enabled: !!accessToken,
    refetchInterval: 60_000,
  });

  // Configure the OS side once: handler, Android channel, action buttons.
  useEffect(() => {
    configurePushHandler();
    void ensureAndroidChannel();
    void ensureNotificationCategories();
  }, []);

  // Re-register the device after every sign-in — a token the server has
  // never seen gets no pushes, and tokens change across reinstalls.
  useEffect(() => {
    if (!hydrated || !accessToken) return;
    void syncDeviceRegistration();
  }, [hydrated, accessToken]);

  // Warm deep links (khetyatra://… and https://khetyatra.app/…).
  useEffect(() => {
    return listenToDeepLinks((route) => {
      router.push(route as any);
    });
  }, [router]);

  // Cold start: wait for the session to hydrate before navigating, and send
  // an unauthenticated guest to login with a redirect back (F6.3).
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    void getInitialLink().then((url) => {
      if (cancelled || !url) return;
      const route = resolveIncomingLink(url);
      if (!route) return;
      const state = useAuthStore.getState();
      const needsAuth = PROTECTED.some((p) => route.startsWith(p));
      if (needsAuth && !state.accessToken && !GUEST_MODE) {
        router.replace(`/auth/login?redirect=${encodeURIComponent(route)}` as any);
        return;
      }
      router.replace(route as any);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, router]);

  // Foreground: the OS banner plus an in-app toast (F6.2).
  useEffect(() => {
    return onNotificationReceived(({ data, title }) => {
      if (data?.kind === "alert") {
        toast.show(title ?? t("push.newAlertFallback"), "error");
      } else if (title) {
        toast.show(title, "info");
      }
    });
  }, [toast, t]);

  // Tap → deep link; "I'm Safe" action → acknowledge without opening the
  // screen, then refresh the inbox so the badge drops (F6.4).
  useEffect(() => {
    return onNotificationOpened(async ({ data, actionIdentifier }) => {
      if (actionIdentifier === IM_SAFE_ACTION && data?.deep_link) {
        try {
          const acked = await warningService.acknowledgeFromPush(data.deep_link);
          if (acked) {
            await queryClient.invalidateQueries({ queryKey: ["notifications"] });
            toast.success(t("push.imSafeAcked"));
          }
        } catch {
          toast.error(t("push.imSafeAckFailed"));
        }
        return;
      }
      if (data?.deep_link) {
        const route = resolveIncomingLink(data.deep_link);
        if (route) router.push(route as any);
      }
    });
  }, [router, toast, t]);

  // Keep the app-icon badge in step with the server's unread count.
  useEffect(() => {
    void setBadgeCount(unread.data ?? 0);
  }, [unread.data]);

  return null;
}
