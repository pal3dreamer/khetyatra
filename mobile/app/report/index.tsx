import React, { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { Button, Card, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, radius, spacing, typography } from "@/core/theme";
import { useAuthStore } from "@/core/auth-store";

/**
 * The report primer.
 *
 * Explains what the app does with the photo before it asks for the camera:
 * EXIF is used to verify the capture, the photo is never published raw, and
 * only verified guests and hosts may file.
 */
export default function ReportPrimerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [asking, setAsking] = useState(false);

  const verified = !!user?.is_verified;

  const onStart = useCallback(async () => {
    if (!hydrated) return;
    if (!user) {
      toast.error(t("report.signInRequired"));
      router.push("/auth/login?redirect=/report");
      return;
    }
    if (!verified) {
      toast.error(t("report.verifyRequired"));
      return;
    }
    setAsking(true);
    router.push("/report/camera");
  }, [hydrated, user, verified, router, toast, t]);

  return (
    <Screen
      title={t("report.title")}
      subtitle={t("report.subtitle")}
    >
      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>{t("report.photoSection")}</Text>
        <Text style={[styles.body, typography.body]}>{t("report.photoBody1")}</Text>
        <Text style={[styles.body, typography.body]}>{t("report.photoBody2")}</Text>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>{t("report.whoCanFile")}</Text>
        <Text style={[styles.body, typography.body]}>{t("report.whoCanFileBody")}</Text>
        {hydrated && !verified ? (
          <View style={styles.notice}>
            <Text style={[styles.noticeText, typography.captionStrong]}>
              {t("report.emailNotVerified")}
            </Text>
          </View>
        ) : null}
      </Card>

      <Button
        label={t("report.openCamera")}
        onPress={onStart}
        loading={asking}
        disabled={hydrated && !verified}
        fullWidth
        testID="open-camera"
      />
      <Text style={[styles.footnote, typography.caption]}>{t("report.cameraFootnote")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700], marginBottom: spacing.xs },
  notice: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  noticeText: { color: colors.warning },
  footnote: { color: colors.ink[500], textAlign: "center" },
});
