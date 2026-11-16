import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { Button, Card, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const role = user?.user_type ?? "guest";

  const onSignOut = async () => {
    await authService.logout();
    toast.success(t("profile.signedOut"));
    router.replace("/auth/login");
  };

  return (
    <Screen title={t("profile.title")}>
      <Card>
        <Text style={[styles.name, typography.title]}>
          {user ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email : t("profile.guest")}
        </Text>
        <Text style={[styles.email, typography.body]}>{user?.email}</Text>
        <View style={styles.badgeRow}>
          <Text style={[styles.role, typography.captionStrong]}>
            {t(`profile.role.${role}`, { defaultValue: role })}
          </Text>
          {user?.is_verified ? (
            <Text style={[styles.verified, typography.captionStrong]}>{t("profile.verified")}</Text>
          ) : (
            <Text style={[styles.unverified, typography.captionStrong]}>
              {t("profile.emailNotVerified")}
            </Text>
          )}
        </View>
      </Card>

      <Card>
        <Text style={[styles.settingsTitle, typography.captionStrong]}>{t("settings.title")}</Text>
        <SettingsRow
          label={t("settings.profile")}
          hint={t("settings.profileHint")}
          onPress={() => router.push("/settings/profile")}
          testID="settings-profile"
        />
        <SettingsRow
          label={t("settings.security")}
          hint={t("settings.securityHint")}
          onPress={() => router.push("/settings/security")}
          testID="settings-security"
        />
        <SettingsRow
          label={t("settings.language")}
          hint={`${t("settings.languageHint")} · ${i18n.language === "hi" ? "हिन्दी" : "English"}`}
          onPress={() => router.push("/settings/language")}
          testID="settings-language"
        />
      </Card>

      <Button label={t("profile.signOut")} variant="secondary" onPress={onSignOut} fullWidth />
    </Screen>
  );
}

/** A tappable settings row — label, hint, chevron. */
function SettingsRow({
  label,
  hint,
  onPress,
  testID,
}: {
  label: string;
  hint?: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.settingsRow, pressed && styles.settingsRowPressed]}
    >
      <View style={styles.settingsRowText}>
        <Text style={[typography.body, styles.settingsLabel]}>{label}</Text>
        {hint ? <Text style={styles.settingsHint}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.ink[300]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  settingsTitle: { color: colors.ink[500], textTransform: "uppercase" },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    borderTopWidth: 1,
    borderTopColor: colors.ink[100],
    gap: spacing.sm,
  },
  settingsRowPressed: { opacity: 0.6 },
  settingsRowText: { flex: 1, paddingVertical: spacing.sm },
  settingsLabel: { color: colors.ink[900] },
  settingsHint: { color: colors.ink[500], ...typography.caption },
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
