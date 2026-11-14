import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { authService } from "@/core/auth-service";
import { useAuthStore } from "@/core/auth-store";
import { Button, Card, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";

/**
 * Profile settings — a *real* save, unlike the web stub (docs/mobile/03 §2.8).
 *
 * PATCHes `/auth/me` with the trimmed fields and updates the session store
 * from the server's response, so the profile tab reflects what was saved.
 */
export default function ProfileSettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);

  const [firstName, setFirstName] = useState(user?.first_name ?? "");
  const [lastName, setLastName] = useState(user?.last_name ?? "");
  const [phone, setPhone] = useState(user?.phone_number ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneDigits = phone.replace(/[^0-9]/g, "");
  const phoneInvalid = phone.trim() !== "" && phoneDigits.length < 10;
  const canSave = firstName.trim().length > 0 && !phoneInvalid;

  const onSave = async () => {
    if (!canSave) {
      setError(firstName.trim() ? "Enter a valid phone number, or leave it empty." : "First name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await authService.updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone_number: phone.trim() || undefined,
      });
      toast.success(t("settings.saved"));
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title={t("settings.profile")}>
      <Card>
        <Field
          label={t("auth.firstName")}
          value={firstName}
          onChangeText={setFirstName}
          autoCapitalize="words"
          testID="settings-first-name"
        />
        <Field
          label={t("auth.lastName")}
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
          testID="settings-last-name"
        />
        <Field
          label={t("auth.phone")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          error={phoneInvalid ? "Enter at least 10 digits." : null}
          testID="settings-phone"
        />
        <View style={styles.readonly}>
          <Text style={[typography.captionStrong, styles.readonlyLabel]}>{t("auth.email")}</Text>
          <Text style={[typography.body, styles.readonlyValue]}>{user?.email}</Text>
          <Text style={styles.muted}>Email changes are not available yet.</Text>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          label={t("common.save")}
          onPress={onSave}
          loading={saving}
          disabled={!canSave}
          fullWidth
          testID="settings-save"
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  readonly: {
    borderTopWidth: 1,
    borderTopColor: colors.ink[100],
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    gap: 2,
  },
  readonlyLabel: { color: colors.ink[700] },
  readonlyValue: { color: colors.ink[900] },
  muted: { color: colors.ink[500], ...typography.caption },
  error: { color: colors.danger, ...typography.caption, marginBottom: spacing.sm },
});
