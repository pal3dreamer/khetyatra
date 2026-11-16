import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { Button, Card, Screen } from "@/ui";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * The report result screen.
 *
 * Shows the credibility score and band the server computed, and — more
 * importantly — what happens next: a human moderator reviews every report,
 * and the photo is never auto-published.
 */
export default function ReportResultScreen() {
  const { t } = useTranslation();
  const { score, band } = useLocalSearchParams<{ score: string; band: string }>();
  const router = useRouter();

  const numericScore = Number(score ?? 0);
  const bandKey = (band ?? "medium").toLowerCase();
  const tone =
    bandKey === "high"
      ? { fg: colors.success, bg: colors.successBg, label: t("report.credibilityHigh") }
      : bandKey === "low"
        ? { fg: colors.warning, bg: colors.warningBg, label: t("report.credibilityLow") }
        : { fg: colors.info, bg: colors.infoBg, label: t("report.credibilityMedium") };

  return (
    <Screen title={t("report.receivedTitle")}>
      <View style={[styles.scoreCard, { backgroundColor: tone.bg }]}>
        <Text style={[styles.score, typography.display, { color: tone.fg }]}>{numericScore}</Text>
        <Text style={[styles.outOf, typography.caption]}>{t("report.scoreOutOf")}</Text>
        <Text style={[styles.band, typography.bodyStrong, { color: tone.fg }]}>{tone.label}</Text>
      </View>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>{t("report.whatNext")}</Text>
        <Text style={[styles.body, typography.body]}>{t("report.nextBody1")}</Text>
        <Text style={[styles.body, typography.body]}>{t("report.nextBody2")}</Text>
      </Card>

      <Button
        label={t("checkout.backToExplore")}
        onPress={() => router.replace("/")}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreCard: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    borderRadius: radius.lg,
    gap: 2,
  },
  score: { fontSize: 44, lineHeight: 52 },
  outOf: { color: colors.ink[500] },
  band: { marginTop: spacing.sm },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700], marginBottom: spacing.xs },
});
