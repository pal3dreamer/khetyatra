import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { Button, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim()) {
      setError(t("common.required"));
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
      // The message is deliberately identical whether or not the account
      // exists — do not leak which emails are registered.
      toast.success(t("auth.resetSent"));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("errors.unknown"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen title={t("auth.resetPassword")} subtitle={t("auth.forgotSubtitle")}>
        <Field
          label={t("auth.email")}
          value={email}
          onChangeText={setEmail}
          error={error}
          placeholder={t("auth.emailPlaceholder")}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          testID="forgot-email"
        />
        <Button
          label={t("auth.sendResetLink")}
          onPress={onSubmit}
          loading={loading}
          disabled={sent}
          fullWidth
        />
        {sent ? <Text style={styles.note}>{t("auth.resetSent")}</Text> : null}
        <Button label={t("auth.backToSignIn")} variant="ghost" onPress={() => router.replace("/auth/login")} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: { color: "#475467", fontSize: 13, textAlign: "center" },
});
