import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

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
  const { score, band } = useLocalSearchParams<{ score: string; band: string }>();
  const router = useRouter();

  const numericScore = Number(score ?? 0);
  const bandKey = (band ?? "medium").toLowerCase();
  const tone =
    bandKey === "high"
      ? { fg: colors.success, bg: colors.successBg, label: "High credibility" }
      : bandKey === "low"
        ? { fg: colors.warning, bg: colors.warningBg, label: "Low credibility" }
        : { fg: colors.info, bg: colors.infoBg, label: "Medium credibility" };

  return (
    <Screen title="Report received">
      <View style={[styles.scoreCard, { backgroundColor: tone.bg }]}>
        <Text style={[styles.score, typography.display, { color: tone.fg }]}>{numericScore}</Text>
        <Text style={[styles.outOf, typography.caption]}>credibility score out of 100</Text>
        <Text style={[styles.band, typography.bodyStrong, { color: tone.fg }]}>{tone.label}</Text>
      </View>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>What happens next</Text>
        <Text style={[styles.body, typography.body]}>
          Your report is in the moderator queue. A human reviews it against the seven credibility
          signals before anything is broadcast.
        </Text>
        <Text style={[styles.body, typography.body]}>
          Nothing is published automatically — the photo and your report stay with the moderation
          desk until a person decides. We will notify you either way.
        </Text>
      </Card>

      <Button label="Back to explore" onPress={() => router.replace("/")} fullWidth />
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
