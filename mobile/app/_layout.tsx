import React, { useEffect, useRef } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import "@/core/i18n";
import { QueryProvider, queryClient } from "@/core/query-client";
import { wireApiToAuth, authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { listenToDeepLinks } from "@/core/deep-links";
import { ToastProvider } from "@/ui/Toast";
import { ErrorBoundary } from "@/ui/ErrorBoundary";
import { OfflineBanner } from "@/ui/OfflineBanner";
import { colors } from "@/core/theme";

/** Routes that require a signed-in user. */
const PROTECTED = ["/trips", "/profile", "/alerts"];
/** Routes only a signed-out user may see. */
const AUTH_ROUTES = ["/auth/login", "/auth/register", "/auth/verify", "/auth/forgot-password", "/auth/reset-password"];

export default function RootLayout() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrate = useAuthStore((s) => s.hydrate);
  const segments = useSegments();
  const router = useRouter();
  const guardRan = useRef(false);

  // Wire the API client to the store once, then hydrate the session.
  useEffect(() => {
    wireApiToAuth();
    void hydrate();
  }, [hydrate]);

  // Pull the profile on cold start so the tab bar shows the right role.
  useEffect(() => {
    if (hydrated && accessToken) {
      void authService.me().catch(() => undefined);
    }
  }, [hydrated, accessToken]);

  // Deep links (khetyatra://… and https://khetyatra.app/…).
  useEffect(() => {
    return listenToDeepLinks((route) => {
      router.push(route as any);
    });
  }, [router]);

  // Auth guard — runs once per session change, after hydration.
  useEffect(() => {
    if (!hydrated || guardRan.current) return;
    guardRan.current = true;

    const first = segments[0] ?? "";
    const isAuthRoute = AUTH_ROUTES.includes(`/${segments.join("/")}`);

    if (!accessToken && !isAuthRoute) {
      router.replace("/auth/login");
      return;
    }
    if (accessToken && isAuthRoute && first === "auth") {
      router.replace("/");
    }
  }, [hydrated, accessToken, segments, router]);

  // When the user signs out mid-session, bounce them to login.
  useEffect(() => {
    if (!hydrated || accessToken) return;
    const first = segments[0] ?? "";
    if (PROTECTED.includes(`/${first}`)) {
      router.replace("/auth/login");
    }
  }, [hydrated, accessToken, segments, router]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <ToastProvider>
            <ErrorBoundary reset={() => queryClient.clear()}>
              <StatusBar style="dark" />
              <OfflineBanner />
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: colors.ink.white },
                  headerTitleStyle: { color: colors.ink[900] },
                  headerTintColor: colors.brand[700],
                  contentStyle: { backgroundColor: colors.ink[50] },
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="auth/login" options={{ title: "Sign in" }} />
                <Stack.Screen name="auth/register" options={{ title: "Create account" }} />
                <Stack.Screen name="auth/verify" options={{ title: "Verify email" }} />
                <Stack.Screen name="auth/forgot-password" options={{ title: "Reset password" }} />
                <Stack.Screen name="auth/reset-password" options={{ title: "New password" }} />
                <Stack.Screen name="dev/gallery" options={{ title: "Component gallery" }} />
              </Stack>
            </ErrorBoundary>
          </ToastProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
