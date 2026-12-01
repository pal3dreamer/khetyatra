import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { Button, Card, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, fonts, gradients, spacing, typography } from "@/core/theme";
import { GUEST_MODE } from "@/core/guest-mode";
import { GlassHero } from "@/ui/GlassHero";

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const role = user?.user_type ?? "guest";

  const displayName = user
    ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email
    : t("profile.guest");
  const monogram = (displayName ?? "").trim().charAt(0).toUpperCase() || "K";

  const onSignOut = async () => {
    await authService.logout();
    toast.success(t("profile.signedOut"));
    router.replace("/auth/login");
  };

  return (
    <Screen>
      <GlassHero title={t("profile.title")} icon="person-outline" />
      <Card style={styles.panel}>
        <View style={styles.identity}>
          <LinearGradient
            colors={[...gradients.hero]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatar}
          >
            <Text style={styles.avatarLetter}>{monogram}</Text>
          </LinearGradient>
          <View style={styles.identityText}>
            <Text style={[styles.name, typography.title]}>{displayName}</Text>
            <Text style={[styles.email, typography.body]}>{user?.email}</Text>
            <View style={styles.badgeRow}>
              <Text style={[styles.role, typography.captionStrong]}>
                {t(`profile.role.${role}`, { defaultValue: role })}
              </Text>
              {user?.is_verified ? (
                <Text style={[styles.verified, typography.captionStrong]}>{t("profile.verified")}</Text>
              ) : !GUEST_MODE ? (
                <Text style={[styles.unverified, typography.captionStrong]}>
                  {t("profile.emailNotVerified")}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </Card>

      <Card style={styles.panel}>
        <Text style={[styles.settingsTitle, typography.captionStrong]}>{t("settings.title")}</Text>
        {!GUEST_MODE ? <SettingsRow
          label={t("settings.profile")}
          hint={t("settings.profileHint")}
          onPress={() => router.push("/settings/profile")}
          testID="settings-profile"
        /> : null}
        {!GUEST_MODE ? <SettingsRow
          label={t("settings.security")}
          hint={t("settings.securityHint")}
          onPress={() => router.push("/settings/security")}
          testID="settings-security"
        /> : null}
        <SettingsRow
          label={t("settings.language")}
          hint={`${t("settings.languageHint")} · ${i18n.language === "hi" ? "हिन्दी" : "English"}`}
          onPress={() => router.push("/settings/language")}
          testID="settings-language"
        />
      </Card>

      {!GUEST_MODE ? <Button label={t("profile.signOut")} variant="secondary" onPress={onSignOut} fullWidth /> : null}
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
  panel: { backgroundColor: colors.glass.panel },
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.base },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: colors.brand[100],
  },
  avatarLetter: { fontFamily: fonts.serifBlack, fontSize: 28, color: colors.ink.white, lineHeight: 32 },
  identityText: { flex: 1, gap: spacing.xxs },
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
  email: { color: colors.ink[500] },
  badgeRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs, flexWrap: "wrap" },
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
