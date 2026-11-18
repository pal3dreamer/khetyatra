import React, { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { warningService } from "@/features/alerts/service";
import { Button, Card, Chip, EmptyState, Screen, Skeleton } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, fonts, radius, spacing, typography } from "@/core/theme";
import { humanError } from "@/core/errors";

/** Severity/status words come back from the server — map them at the display site only. */
const levelKey = (level: string) => `alerts.level.${level.toLowerCase()}`;

/** Severity → hero tone: heat for critical, marigold for the rest. */
const SEVERITY_TONE: Record<string, { bg: string; fg: string; glyph: string; gradient: readonly [string, string] }> = {
  Critical: { bg: colors.risk.redBg, fg: colors.risk.red, glyph: "✕", gradient: ["#C62F24", "#7E1A12"] },
  High: { bg: colors.risk.orangeBg, fg: colors.accent.chili, glyph: "✕", gradient: ["#E8722C", "#C62F24"] },
  Medium: { bg: colors.risk.yellowBg, fg: colors.risk.yellow, glyph: "◆", gradient: ["#E8890C", "#C26A00"] },
  Low: { bg: colors.risk.greenBg, fg: colors.risk.green, glyph: "●", gradient: ["#248A5B", "#0E4730"] },
};

/**
 * Warning detail.
 *
 * The route carries an id **or** a human code — push notifications carry the
 * id, web links carry the code (docs/mobile/01 §10.1 amendment 6). The list
 * endpoint is searched for both.
 */
export default function WarningDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [acking, setAcking] = useState(false);

  const warningQuery = useQuery({
    queryKey: ["warning", code],
    queryFn: async () => {
      const result = await warningService.list({ status: "all", limit: 100 });
      const match = result.items.find(
        (w) =>
          String(w.id) === String(code) ||
          w.id.toUpperCase() === String(code).toUpperCase()
      );
      if (!match) {
        // The code may live outside the first page — pull the raw list.
        const raw = await warningService.list({ status: "all", limit: 200 });
        const rawMatch = raw.items.find(
          (w) =>
            String(w.id) === String(code) ||
            w.id.toUpperCase() === String(code).toUpperCase()
        );
        return rawMatch ?? null;
      }
      return match;
    },
    enabled: !!code,
  });

  const warning = warningQuery.data;

  const onImSafe = useCallback(async () => {
    if (!warning) return;
    setAcking(true);
    try {
      await warningService.acknowledge(warning.id);
      toast.success(t("alerts.ackSuccess"));
    } catch (err) {
      toast.error(humanError(err, t, "alerts.ackFailed"));
    } finally {
      setAcking(false);
    }
  }, [warning, toast, t]);

  if (warningQuery.isLoading) {
    return (
      <Screen title={t("alerts.warningTitle")}>
        <Skeleton height={160} />
      </Screen>
    );
  }

  if (!warning) {
    return (
      <Screen title={t("alerts.warningTitle")}>
        <EmptyState
          title={t("alerts.notFoundTitle")}
          message={t("alerts.notFoundMessage")}
          actionLabel={t("alerts.backToAlerts")}
          onAction={() => router.replace("/alerts")}
        />
      </Screen>
    );
  }

  const tone = SEVERITY_TONE[warning.severity] ?? SEVERITY_TONE.Low;

  return (
    <Screen title={warning.title} subtitle={warning.farmName ?? t("offline.areaWide")}>
      <LinearGradient
        colors={[...tone.gradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroGlyphWrap}>
          <Text style={styles.heroGlyph}>{tone.glyph}</Text>
        </View>
        <View style={styles.headerRow}>
          <Chip
            label={t(levelKey(warning.severity), { defaultValue: warning.severity })}
            tone={warning.severity === "Critical" || warning.severity === "High" ? "danger" : "warning"}
          />
          <Chip
            label={t(`alerts.status.${warning.status.toLowerCase()}`, { defaultValue: warning.status })}
            tone="brand"
          />
        </View>
      </LinearGradient>

      <Card>
        <Text style={[styles.body, typography.body]}>{warning.description}</Text>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>{t("alerts.details")}</Text>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.epicentre")}</Text>
          <Text style={[styles.detailValue, typography.body]}>
            {warning.epicenterLat.toFixed(3)}, {warning.epicenterLng.toFixed(3)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.impactRadius")}</Text>
          <Text style={[styles.detailValue, typography.body]}>
            {t("alerts.km", { km: warning.impactRadiusKm })}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.issued")}</Text>
          <Text style={[styles.detailValue, typography.body]}>{warning.issuedAt}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.expires")}</Text>
          <Text style={[styles.detailValue, typography.body]}>{warning.expiresAt}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.affectedBookings")}</Text>
          <Text style={[styles.detailValue, typography.body]}>{warning.affectedBookingsCount}</Text>
        </View>
      </Card>

      <Button
        label={t("alerts.safe")}
        onPress={onImSafe}
        loading={acking}
        fullWidth
        testID="im-safe"
      />
      <Text style={[styles.footnote, typography.caption]}>
        {t("alerts.safeFootnote")}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.base,
    borderRadius: radius.xl,
    padding: spacing.base,
  },
  heroGlyphWrap: {
    width: 56,
    height: 56,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroGlyph: { fontSize: 26, lineHeight: 30, color: colors.ink[900], fontFamily: fonts.serifBlack },
  headerRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap", flex: 1 },
  body: { color: colors.ink[700] },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink[100],
    gap: spacing.md,
  },
  detailLabel: { color: colors.ink[500] },
  detailValue: { color: colors.ink[900], flexShrink: 1, textAlign: "right" },
  footnote: { color: colors.ink[500], textAlign: "center" },
});
