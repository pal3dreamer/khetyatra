import React, { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { Button, Card, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";

/**
 * Security settings (docs/mobile/03 §2.8).
 *
 * Password changes ride the forgot-password email flow (same as web — no
 * separate change-password endpoint exists). Sign-out-all revokes every
 * refresh session the account holds via `POST /auth/logout {all: true}`.
 */
export default function SecuritySettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<"single" | "all" | null>(null);

  const onSignOut = async () => {
    setBusy("single");
    await authService.logout();
    toast.success(t("settings.signedOut"));
    router.replace("/auth/login");
  };

  const onSignOutAll = async () => {
    setBusy("all");
    await authService.logoutAll();
    toast.success(t("settings.signedOutAll"));
    router.replace("/auth/login");
  };

  return (
    <Screen title={t("settings.security")}>
      <Card>
        <Text style={[styles.title, typography.heading]}>{t("settings.changePassword")}</Text>
        <Text style={styles.muted}>{t("settings.changePasswordHint")}</Text>
        <Button
          label={t("auth.resetPassword")}
          variant="secondary"
          fullWidth
          onPress={() => router.push("/auth/forgot-password")}
          testID="security-change-password"
        />
      </Card>

      <Card>
        <Text style={[styles.title, typography.heading]}>{t("common.signOut")}</Text>
        <Text style={styles.muted}>Ends this session only. Other devices stay signed in.</Text>
        <Button
          label={t("common.signOut")}
          variant="secondary"
          fullWidth
          onPress={onSignOut}
          loading={busy === "single"}
          testID="security-logout"
        />
      </Card>

      <Card>
        <Text style={[styles.title, typography.heading]}>{t("settings.logoutAll")}</Text>
        <Text style={styles.muted}>{t("settings.logoutAllHint")}</Text>
        <Button
          label={t("settings.logoutAll")}
          variant="danger"
          fullWidth
          onPress={onSignOutAll}
          loading={busy === "all"}
          testID="security-logout-all"
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink[900] },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2, marginBottom: spacing.sm },
});
