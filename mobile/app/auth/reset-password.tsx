import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { Button, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";

export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const { token } = useLocalSearchParams<{ token?: string }>();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const next: typeof errors = {};
    if (!password) next.password = t("common.required");
    else if (password.length < 8) next.password = t("auth.passwordTooShort");
    if (confirm !== password) next.confirm = t("auth.passwordMismatch");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (!token) {
      toast.error(t("auth.resetTokenMissing"));
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(token, password);
      toast.success(t("auth.resetDone"));
      router.replace("/auth/login");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("errors.unknown"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen title={t("auth.newPasswordTitle")} subtitle={t("auth.newPasswordSubtitle")}>
        <Field
          label={t("auth.password")}
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
          textContentType="newPassword"
          testID="reset-password"
        />
        <Field
          label={t("auth.confirmPassword")}
          value={confirm}
          onChangeText={setConfirm}
          error={errors.confirm}
          secureTextEntry
          textContentType="newPassword"
        />
        <Button label={t("auth.updatePassword")} onPress={onSubmit} loading={loading} fullWidth />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
