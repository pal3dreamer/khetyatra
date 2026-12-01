import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { Button, Chip, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";
import { humanError } from "@/core/errors";
import { ApiError } from "@/core/api";

export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [userType, setUserType] = useState<"guest" | "host">("guest");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string | undefined> = {};
    if (!firstName.trim()) next.firstName = t("common.required");
    if (!lastName.trim()) next.lastName = t("common.required");
    if (!email.trim()) next.email = t("common.required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t("auth.invalidEmail");
    if (!password) next.password = t("common.required");
    else if (password.length < 8) next.password = t("auth.passwordTooShort");
    if (confirm !== password) next.confirm = t("auth.passwordMismatch");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await authService.register({
        email: email.trim(),
        password,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone_number: phone.trim() || undefined,
        user_type: userType,
      });
      router.replace({ pathname: "/auth/verify", params: { email: email.trim() } });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && /^Email already registered\.?$/i.test(err.message.trim())) {
        router.replace({ pathname: "/auth/verify", params: { email: email.trim() } });
        return;
      }
      toast.error(humanError(err, t, "errors.unknown"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
        <View style={styles.roleRow}>
          <Chip
            label={t("auth.roleGuest")}
            selected={userType === "guest"}
            onPress={() => setUserType("guest")}
            tone="brand"
          />
          <Chip
            label={t("auth.roleHost")}
            selected={userType === "host"}
            onPress={() => setUserType("host")}
            tone="brand"
          />
        </View>

        <Field
          label={t("auth.firstName")}
          value={firstName}
          onChangeText={setFirstName}
          error={errors.firstName}
          autoCapitalize="words"
          testID="register-first-name"
        />
        <Field
          label={t("auth.lastName")}
          value={lastName}
          onChangeText={setLastName}
          error={errors.lastName}
          autoCapitalize="words"
        />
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
        />
        <Field
          label={t("auth.phone")}
          value={phone}
          onChangeText={setPhone}
          placeholder={t("auth.phonePlaceholder")}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
        />
        <Field
          label={t("auth.password")}
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
          textContentType="newPassword"
        />
        <Field
          label={t("auth.confirmPassword")}
          value={confirm}
          onChangeText={setConfirm}
          error={errors.confirm}
          secureTextEntry
          textContentType="newPassword"
        />

        <Button
          label={t("auth.signUp")}
          onPress={onSubmit}
          loading={loading}
          fullWidth
          testID="register-submit"
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("auth.haveAccount")}</Text>
          <Link href="/auth/login" asChild>
            <Text style={styles.link}>{t("auth.signIn")}</Text>
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  roleRow: { flexDirection: "row", gap: spacing.sm },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  footerText: { color: colors.ink[500], ...typography.body },
  link: { color: colors.brand[700], ...typography.bodyStrong },
});
