import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { warningService, reportService } from "@/features/alerts/service";
import { Card, Chip, Screen, SkeletonCard } from "@/ui";
import { colors, spacing, typography } from "@/core/theme";

/**
 * The Live dashboard.
 *
 * A read-only 30-second poll of the three things that matter when conditions
 * are moving: active broadcasts, verified reports and the freshness of the
 * data behind them. No map in v1 (deliberately out of scope).
 */
const POLL_MS = 30_000;

/** Severity words come back from the server — map them at the display site only. */
const levelKey = (level: string) => `alerts.level.${level.toLowerCase()}`;

export default function LiveDashboardScreen() {
  const { t } = useTranslation();
  const warnings = useQuery({
    queryKey: ["warnings", { status: "Active" }],
    queryFn: () => warningService.list({ status: "Active", limit: 10 }),
    refetchInterval: POLL_MS,
  });

  const reports = useQuery({
    queryKey: ["reports", "confirmed"],
    queryFn: () => reportService.listConfirmed(10),
    refetchInterval: POLL_MS,
  });

  const health = useQuery({
    queryKey: ["sources", "health"],
    queryFn: warningService.sourceHealth,
    refetchInterval: POLL_MS,
  });

  const sources: any[] = (health.data as any)?.sources ?? [];

  return (
    <Screen title={t("alerts.live")} subtitle={t("alerts.liveSubtitle")}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("alerts.dataFreshness")}</Text>
          {health.isLoading ? (
            <SkeletonCard lines={2} />
          ) : sources.length === 0 ? (
            <Text style={[styles.body, typography.body]}>
              {t("alerts.sourceUnavailable")}
            </Text>
          ) : (
            sources.map((source: any) => (
              <View key={source.source_name ?? source.sourceName} style={styles.sourceRow}>
                <Text style={[styles.sourceName, typography.bodyStrong]}>
                  {source.source_name ?? source.sourceName}
                </Text>
                <Chip
                  label={
                    source.is_healthy ?? source.isHealthy
                      ? t("alerts.healthy")
                      : t("alerts.stale")
                  }
                  tone={source.is_healthy ?? source.isHealthy ? "brand" : "warning"}
                />
                {source.ageMinutes != null ? (
                  <Text style={styles.muted}>{t("alerts.minOld", { min: source.ageMinutes })}</Text>
                ) : null}
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("alerts.activeBroadcasts")}</Text>
          {warnings.isLoading ? (
            <SkeletonCard lines={2} />
          ) : (warnings.data?.items ?? []).length === 0 ? (
            <Text style={[styles.body, typography.body]}>{t("alerts.nothingActive")}</Text>
          ) : (
            (warnings.data?.items ?? []).map((w) => (
              <View key={w.id} style={styles.item}>
                <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                  {w.title}
                </Text>
                <Text style={styles.muted}>
                  {t("alerts.warningMeta", {
                    severity: t(levelKey(w.severity ?? ""), { defaultValue: w.severity ?? "" }),
                    km: w.impactRadiusKm,
                  })}
                </Text>
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("alerts.verifiedReports")}</Text>
          {reports.isLoading ? (
            <SkeletonCard lines={2} />
          ) : (reports.data ?? []).length === 0 ? (
            <Text style={[styles.body, typography.body]}>
              {t("alerts.noVerifiedReports")}
            </Text>
          ) : (
            (reports.data ?? []).map((r: any) => (
              <View key={r.id} style={styles.item}>
                <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                  {r.details || r.claimed_type || t("alerts.hazardReport")}
                </Text>
                <Text style={styles.muted}>
                  {t("alerts.reportMeta", {
                    severity: t(levelKey(r.severity ?? ""), { defaultValue: r.severity ?? "" }),
                    location: r.location_name ?? r.latitude ?? "",
                  })}
                </Text>
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("alerts.needHelp")}</Text>
          <Text style={[styles.body, typography.body]}>
            {t("alerts.emergencyHelp")}
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.base, gap: spacing.base, paddingBottom: spacing.xxl },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
  body: { color: colors.ink[700] },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  sourceName: { color: colors.ink[900], flex: 1 },
  item: {
    borderTopWidth: 1,
    borderTopColor: colors.ink[100],
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  itemTitle: { color: colors.ink[900] },
  muted: { color: colors.ink[500], ...typography.caption },
});
