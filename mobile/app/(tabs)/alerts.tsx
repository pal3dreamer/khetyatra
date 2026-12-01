import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import * as Location from "expo-location";

import { warningService } from "@/features/alerts/service";
import { PushPriming } from "@/features/push/PushPriming";
import { Button, Card, Chip, EmptyState, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";
import { todayISO } from "@khetyatra/shared";
import { humanError } from "@/core/errors";
import { GlassHero } from "@/ui/GlassHero";

const SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
const PAGE_SIZE = 20;

/** The severity rail down the left edge — colour echoes the severity chip. */
const SEVERITY_RAIL: Record<string, string> = {
  Critical: colors.risk.red,
  High: colors.accent.chili,
  Medium: colors.accent.saffron,
  Low: colors.brand[500],
};

/** Severity chips and the safety query share one word bank (low … critical). */
const levelKey = (level: string) => `alerts.level.${level.toLowerCase()}`;

/** Risk words come back from the safety query — low / moderate / high / severe. */
const RISK_LEVEL_KEYS = [
  "alerts.level.low",
  "alerts.level.moderate",
  "alerts.level.high",
  "alerts.level.severe",
];

export default function AlertsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();

  const [severity, setSeverity] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string>("Active");
  const [offset, setOffset] = useState(0);
  const [safety, setSafety] = useState<any>(null);

  const warningsQuery = useQuery({
    queryKey: ["warnings", { severity, status, offset }],
    queryFn: () => warningService.list({ severity, status, limit: PAGE_SIZE, offset }),
  });

  const warnings = useMemo(() => warningsQuery.data?.items ?? [], [warningsQuery.data]);
  const hasMore = warningsQuery.data?.hasMore ?? false;

  const onRefresh = useCallback(async () => {
    setOffset(0);
    try {
      await warningsQuery.refetch();
    } catch (err) {
      toast.error(humanError(err, t, "alerts.refreshFailed"));
    }
  }, [warningsQuery, toast, t]);

  const onLoadMore = () => {
    if (hasMore && !warningsQuery.isFetching) setOffset((o) => o + PAGE_SIZE);
  };

  /** The guest's own area — the "is it safe where I am?" card. */
  const onCheckMyArea = useCallback(async () => {
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") {
        toast.error(t("alerts.locationPermission"));
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      const result = await warningService.safetyQuery({
        state: "Uttarakhand",
        district: "Chamoli",
        latitude,
        longitude,
        date: todayISO(),
      });
      setSafety(result);
    } catch (err) {
      toast.error(humanError(err, t, "alerts.checkAreaFailed"));
    }
  }, [toast, t]);

  return (
    <Screen scroll={false} contentStyle={styles.screen}>
      <FlatList
        data={warnings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <GlassHero
              icon="shield-checkmark-outline"
              title={t("alerts.title")}
              subtitle={t("alerts.subtitle")}
            />
            <Card style={styles.controls}>
              <Button
                label={t("alerts.live")}
                variant="ghost"
                onPress={() => router.push("/alerts/live")}
                testID="go-live"
              />
              <View style={styles.chips}>
                <Chip
                  label={t("alerts.status.active")}
                  selected={status === "Active"}
                  onPress={() => {
                    setStatus("Active");
                    setOffset(0);
                  }}
                  tone="brand"
                />
                <Chip
                  label={t("common.all")}
                  selected={status === "all"}
                  onPress={() => {
                    setStatus("all");
                    setOffset(0);
                  }}
                />
                {SEVERITIES.map((s) => (
                  <Chip
                    key={s}
                    label={t(levelKey(s))}
                    selected={severity === s}
                    onPress={() => {
                      setSeverity(severity === s ? undefined : s);
                      setOffset(0);
                    }}
                    tone={
                      s === "Critical" || s === "High"
                        ? "danger"
                        : s === "Low"
                          ? "brand"
                          : "warning"
                    }
                  />
                ))}
              </View>

              <Button
                label={t("alerts.checkArea")}
                variant="secondary"
                onPress={onCheckMyArea}
                fullWidth
                testID="check-my-area"
              />

              <Button
                label={t("alerts.reportHazard")}
                variant="secondary"
                onPress={() => router.push("/report")}
                fullWidth
                testID="report-cta"
              />
            </Card>
            <PushPriming context="alerts" />

            {safety ? (
              <Card style={styles.safetyCard}>
                <Text style={[styles.safetyTitle, typography.heading]}>{t("alerts.yourArea")}</Text>
                <Text style={[styles.body, typography.body]}>
                  {RISK_LEVEL_KEYS[safety.overall_level]
                    ? t(RISK_LEVEL_KEYS[safety.overall_level])
                    : t("alerts.insufficientData")}
                </Text>
                {safety?.disclaimer ? (
                  <Text style={[styles.muted, typography.caption]}>{safety.disclaimer}</Text>
                ) : null}
              </Card>
            ) : null}
          </View>
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={warningsQuery.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.brand[700]}
          />
        }
        ListEmptyComponent={
          warningsQuery.isLoading ? (
            <View style={styles.list}>
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
            </View>
          ) : warningsQuery.error ? (
            <EmptyState
              title={t("alerts.loadError")}
              message={humanError(warningsQuery.error, t, "common.pleaseTryAgain")}
              actionLabel={t("common.retry")}
              onAction={() => void warningsQuery.refetch()}
            />
          ) : (
            <EmptyState title={t("alerts.empty")} message={t("alerts.notifyChange")} />
          )
        }
        renderItem={({ item }) => (
          <Card
            onPress={() => router.push(`/alerts/warning/${encodeURIComponent(item.id)}`)}
            style={[
              styles.rail,
              { borderLeftColor: SEVERITY_RAIL[item.severity] ?? colors.ink[200] },
            ]}
          >
            <View style={styles.headRow}>
              <Text style={[styles.title, typography.heading]} numberOfLines={2}>
                {item.title}
              </Text>
              <Chip
                label={t(levelKey(item.severity), { defaultValue: item.severity })}
                tone={
                  item.severity === "Critical" || item.severity === "High" ? "danger" : "warning"
                }
              />
            </View>
            <Text style={[styles.description, typography.body]} numberOfLines={3}>
              {item.description}
            </Text>
            <View style={styles.footRow}>
              <Text style={styles.meta}>{item.farmName ?? t("offline.areaWide")}</Text>
              <Text style={styles.meta}>{t("alerts.kmRadius", { km: item.impactRadiusKm })}</Text>
            </View>
          </Card>
        )}
        ListFooterComponent={
          hasMore ? (
            <Button
              label={t("common.loadMore")}
              variant="ghost"
              onPress={onLoadMore}
              loading={warningsQuery.isFetching}
            />
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: 0 },
  header: { gap: spacing.md },
  controls: { backgroundColor: colors.glass.panel, gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  safetyCard: { backgroundColor: colors.brand[50], borderColor: colors.brand[200] },
  safetyTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  list: { gap: spacing.lg, paddingBottom: spacing.xxl },
  rail: { borderLeftWidth: 6, paddingLeft: spacing.md },
  headRow: { gap: spacing.sm },
  title: { color: colors.ink[900] },
  description: { color: colors.ink[700], marginTop: spacing.xs },
  footRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  meta: { color: colors.ink[500], ...typography.caption },
  body: { color: colors.ink[700] },
  muted: { color: colors.ink[500], marginTop: spacing.xs },
});
