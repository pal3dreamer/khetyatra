import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { Button, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";

type Status = "idle" | "working" | "done" | "failed";

/**
 * Email verification.
 *
 * Reached from the email link (`khetyatra://auth/verify?token=…`) or typed
 * manually. The backend's verify endpoint is idempotent for an already
 * verified address, so a double tap is harmless.
 */
export default function VerifyEmailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const { token } = useLocalSearchParams<{ token?: string }>();

  // A token in the URL means we are already verifying — no "idle" flash.
  const [status, setStatus] = useState<Status>(() => (token ? "working" : "idle"));

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    const run = async () => {
      try {
        await authService.verifyEmail(token);
        if (cancelled) return;
        setStatus("done");
        toast.success(t("auth.verifySuccess"));
      } catch (err) {
        if (cancelled) return;
        setStatus("failed");
        toast.error(err instanceof ApiError ? err.message : t("auth.verifyFailed"));
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [token, toast, t]);

  const message =
    status === "working"
      ? t("auth.verifying")
      : status === "done"
        ? t("auth.verifySuccess")
        : status === "failed"
          ? t("auth.verifyFailed")
          : "We sent a verification link to your email address.";

  return (
    <Screen title="Verify your email" subtitle="Paste the code from your verification email.">
      <View style={styles.card}>
        <Text style={[styles.body, typography.body]}>{message}</Text>
      </View>

      <Button
        label="Sign in"
        variant="secondary"
        onPress={() => router.replace("/auth/login")}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.base,
    backgroundColor: colors.ink.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.ink[200],
  },
  body: { color: colors.ink[700] },
});
