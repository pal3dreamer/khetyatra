import React from "react";
import { Redirect, Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { GUEST_MODE } from "@/core/guest-mode";
import { colors, typography } from "@/core/theme";

export default function AuthLayout() {
  const { t } = useTranslation();
  if (GUEST_MODE) return <Redirect href="/" />;

  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: colors.ink.white },
      headerTitleStyle: { color: colors.ink[900], ...typography.heading },
      headerTintColor: colors.brand[700],
      contentStyle: { backgroundColor: colors.ink[50] },
    }}>
      <Stack.Screen name="login" options={{ title: t("auth.signIn") }} />
      <Stack.Screen name="register" options={{ title: t("auth.signUp") }} />
      <Stack.Screen name="verify" options={{ title: t("auth.verifyTitle") }} />
      <Stack.Screen name="forgot-password" options={{ title: t("auth.forgotPassword") }} />
      <Stack.Screen name="reset-password" options={{ title: t("auth.resetPassword") }} />
    </Stack>
  );
}
