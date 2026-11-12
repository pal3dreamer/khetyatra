import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { Button, Card, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);

  const onSignOut = async () => {
    await authService.logout();
    toast.success("Signed out.");
    router.replace("/auth/login");
  };

  return (
    <Screen title={t("profile.title")}>
      <Card>
        <Text style={[styles.name, typography.title]}>
          {user ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email : "Guest"}
        </Text>
        <Text style={[styles.email, typography.body]}>{user?.email}</Text>
        <View style={styles.badgeRow}>
          <Text style={[styles.role, typography.captionStrong]}>{user?.user_type ?? "guest"}</Text>
          {user?.is_verified ? (
            <Text style={[styles.verified, typography.captionStrong]}>verified</Text>
          ) : (
            <Text style={[styles.unverified, typography.captionStrong]}>email not verified</Text>
          )}
        </View>
      </Card>

      <Button label={t("profile.signOut")} variant="secondary" onPress={onSignOut} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { color: colors.ink[900] },
  email: { color: colors.ink[500], marginTop: spacing.xxs },
  badgeRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  role: {
    color: colors.brand[800],
    backgroundColor: colors.brand[50],
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
    textTransform: "uppercase",
  },
  verified: { color: colors.success },
  unverified: { color: colors.warning },
});
