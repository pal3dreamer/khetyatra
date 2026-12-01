import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { Button, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";
import { humanError } from "@/core/errors";

type Status = "idle" | "working" | "done" | "failed";

/**
 * Email verification.
 *
 * Reached from the email link (`khetyatra://auth/verify?token=…`) or the
 * resend flow. The backend's verify endpoint is idempotent for an already
 * verified address, so a double tap is harmless.
 */
export default function VerifyEmailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const { token, email: initialEmail } = useLocalSearchParams<{ token?: string; email?: string }>();
  const [email, setEmail] = useState(typeof initialEmail === "string" ? initialEmail : "");
  const [resending, setResending] = useState(false);
  const [delivery, setDelivery] = useState<Awaited<ReturnType<typeof authService.resendVerification>> | "failed" | null>(null);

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
        toast.error(humanError(err, t, "auth.verifyFailed"));
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [token, toast, t]);

  const resend = async () => {
    if (resending) return;
    setResending(true);
    setDelivery(null);
    try {
      setDelivery(await authService.resendVerification(email.trim()));
    } catch {
      setDelivery("failed");
    } finally {
      setResending(false);
    }
  };

  const message =
    status === "working"
      ? t("auth.verifying")
      : status === "done"
        ? t("auth.verifySuccess")
        : status === "failed"
          ? t("auth.verifyFailed")
          : t("auth.verifyLinkHelp");

  const deliveryMessages = {
    requested: t("auth.verificationRequested"),
    alreadyVerified: t("auth.alreadyVerified"),
    unavailable: t("auth.verificationUnavailable"),
    noAccount: t("auth.verificationNoAccount"),
    rateLimited: t("auth.verificationRateLimited"),
    failed: t("auth.verificationDeliveryFailed"),
  };

  return (
    <Screen title={t("auth.verifyTitle")}>
      <View style={styles.card}>
        <Text accessibilityLiveRegion="polite" style={[styles.body, typography.body]}>{delivery ? deliveryMessages[delivery] : message}</Text>
      </View>

      {status !== "working" && status !== "done" && delivery !== "alreadyVerified" ? (
        <>
          <Field label={t("auth.email")} value={email} editable={!resending}
            onChangeText={(value) => { setEmail(value); setDelivery(null); }}
            autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
            textContentType="emailAddress" testID="verification-email" />
          <Button label={t("auth.resendVerification")} onPress={resend} loading={resending}
            disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}
            fullWidth testID="verification-resend" />
        </>
      ) : null}

      <Button
        label={t("common.signIn")}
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
