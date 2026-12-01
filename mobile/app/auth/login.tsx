import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { Button, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";
import { humanError } from "@/core/errors";

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const hydrated = useAuthStore((s) => s.hydrated);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  if (hydrated && accessToken) {
    return <Redirect href={(redirect as any) || "/"} />;
  }

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = t("common.required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t("auth.invalidEmail");
    if (!password) next.password = t("common.required");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await authService.login(email.trim(), password);
      toast.success(t("auth.welcomeBack"));
      router.replace((redirect as any) || "/");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && /^Please verify your email address before logging in\b/i.test(err.message)) {
        router.push({ pathname: "/auth/verify", params: { email: email.trim() } });
        return;
      }
      const message =
        err instanceof ApiError && err.status === 401
          ? t("auth.invalidCredentials")
          : humanError(err, t);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen title={t("auth.signInTitle")} subtitle={t("auth.signInSubtitle")}>
        <Field
          label={t("auth.email")}
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          placeholder={t("auth.emailPlaceholder")}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          testID="login-email"
        />
        <Field
          label={t("auth.password")}
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
          textContentType="password"
          testID="login-password"
        />
        <Button
          label={t("auth.signIn")}
          onPress={onSubmit}
          loading={loading}
          fullWidth
          testID="login-submit"
        />

        <View style={styles.links}>
          <Link href="/auth/forgot-password" asChild>
            <Text style={styles.link}>{t("auth.forgotPassword")}</Text>
          </Link>
          <Link href={{ pathname: "/auth/verify", params: { email: email.trim() } }} asChild>
            <Text style={styles.link}>{t("auth.resendVerification")}</Text>
          </Link>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("auth.noAccount")}</Text>
          <Link href="/auth/register" asChild>
            <Text style={styles.linkStrong}>{t("auth.signUp")}</Text>
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  links: { alignItems: "center", marginTop: spacing.md, gap: spacing.base },
  link: { color: colors.brand[700], ...typography.captionStrong },
  linkStrong: { color: colors.brand[700], ...typography.bodyStrong },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.xl,
  },
  footerText: { color: colors.ink[500], ...typography.body },
});
