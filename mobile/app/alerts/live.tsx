import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";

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

export default function LiveDashboardScreen() {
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
    <Screen title="Live" subtitle="Updates every 30 seconds">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>Data freshness</Text>
          {health.isLoading ? (
            <SkeletonCard lines={2} />
          ) : sources.length === 0 ? (
            <Text style={[styles.body, typography.body]}>
              Source health is unavailable right now.
            </Text>
          ) : (
            sources.map((source: any) => (
              <View key={source.source_name ?? source.sourceName} style={styles.sourceRow}>
                <Text style={[styles.sourceName, typography.bodyStrong]}>
                  {source.source_name ?? source.sourceName}
                </Text>
                <Chip
                  label={source.is_healthy ?? source.isHealthy ? "Healthy" : "Stale"}
                  tone={source.is_healthy ?? source.isHealthy ? "brand" : "warning"}
                />
                {source.ageMinutes != null ? (
                  <Text style={styles.muted}>{source.ageMinutes} min old</Text>
                ) : null}
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>Active broadcasts</Text>
          {warnings.isLoading ? (
            <SkeletonCard lines={2} />
          ) : (warnings.data?.items ?? []).length === 0 ? (
            <Text style={[styles.body, typography.body]}>Nothing active right now.</Text>
          ) : (
            (warnings.data?.items ?? []).map((w) => (
              <View key={w.id} style={styles.item}>
                <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                  {w.title}
                </Text>
                <Text style={styles.muted}>{w.severity} · {w.impactRadiusKm} km</Text>
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>Verified reports</Text>
          {reports.isLoading ? (
            <SkeletonCard lines={2} />
          ) : (reports.data ?? []).length === 0 ? (
            <Text style={[styles.body, typography.body]}>
              No verified reports yet. Reports appear here after a human moderator confirms them.
            </Text>
          ) : (
            (reports.data ?? []).map((r: any) => (
              <View key={r.id} style={styles.item}>
                <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                  {r.details || r.claimed_type || "Hazard report"}
                </Text>
                <Text style={styles.muted}>
                  {r.severity} · {r.location_name ?? r.latitude}
                </Text>
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>Need help now?</Text>
          <Text style={[styles.body, typography.body]}>
            In an emergency call 112. For mountain rescue in Uttarakhand call the state control room
            on 136069 (or 1800-120-136).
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
