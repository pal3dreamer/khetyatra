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
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";
import { todayISO } from "@khetyatra/shared";

const SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
const PAGE_SIZE = 20;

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
    queryFn: () =>
      warningService.list({ severity, status, limit: PAGE_SIZE, offset }),
  });

  const warnings = useMemo(() => warningsQuery.data?.items ?? [], [warningsQuery.data]);
  const hasMore = warningsQuery.data?.hasMore ?? false;

  const onRefresh = useCallback(async () => {
    setOffset(0);
    try {
      await warningsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not refresh alerts.");
    }
  }, [warningsQuery, toast]);

  const onLoadMore = () => {
    if (hasMore && !warningsQuery.isFetching) setOffset((o) => o + PAGE_SIZE);
  };

  /** The guest's own area — the "is it safe where I am?" card. */
  const onCheckMyArea = useCallback(async () => {
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") {
        toast.error("Location permission is needed to check your area.");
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
      toast.error(err instanceof ApiError ? err.message : "Could not check your area.");
    }
  }, [toast]);

  return (
    <Screen
      title={t("alerts.title")}
      subtitle="Active hazard warnings near your stays"
      scroll={false}
      headerRight={
        <Button
          label="Live"
          variant="ghost"
          onPress={() => router.push("/alerts/live")}
          testID="go-live"
        />
      }
    >
      <View style={styles.chips}>
        <Chip label="Active" selected={status === "Active"} onPress={() => { setStatus("Active"); setOffset(0); }} tone="brand" />
        <Chip label="All" selected={status === "all"} onPress={() => { setStatus("all"); setOffset(0); }} />
        {SEVERITIES.map((s) => (
          <Chip
            key={s}
            label={s}
            selected={severity === s}
            onPress={() => { setSeverity(severity === s ? undefined : s); setOffset(0); }}
            tone={s === "Critical" || s === "High" ? "danger" : "warning"}
          />
        ))}
      </View>

      <Button
        label="Check the safety of my area"
        variant="secondary"
        onPress={onCheckMyArea}
        fullWidth
        testID="check-my-area"
      />

      <PushPriming context="alerts" />

      <Button
        label="Report a hazard you can see"
        variant="secondary"
        onPress={() => router.push("/report")}
        fullWidth
        testID="report-cta"
      />

      {safety ? (
        <Card style={styles.safetyCard}>
          <Text style={[styles.safetyTitle, typography.heading]}>Your area right now</Text>
          <Text style={[styles.body, typography.body]}>
            {safety?.overall_level_name ?? "Unknown"}
            {safety?.overall_level >= 0
              ? ` — ${["Low", "Moderate", "High", "Severe"][safety.overall_level]} risk`
              : " — insufficient data"}
          </Text>
          {safety?.disclaimer ? (
            <Text style={[styles.muted, typography.caption]}>{safety.disclaimer}</Text>
          ) : null}
        </Card>
      ) : null}

      <FlatList
        data={warnings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.4}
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
              title="Could not load alerts"
              message={warningsQuery.error instanceof ApiError ? warningsQuery.error.message : "Please try again."}
              actionLabel="Try again"
              onAction={() => void warningsQuery.refetch()}
            />
          ) : (
            <EmptyState
              title={t("alerts.empty")}
              message="We will notify you as soon as that changes."
            />
          )
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/alerts/warning/${encodeURIComponent(item.id)}`)}>
            <View style={styles.headRow}>
              <Text style={[styles.title, typography.heading]} numberOfLines={2}>
                {item.title}
              </Text>
              <Chip
                label={item.severity}
                tone={item.severity === "Critical" || item.severity === "High" ? "danger" : "warning"}
              />
            </View>
            <Text style={[styles.description, typography.body]} numberOfLines={3}>
              {item.description}
            </Text>
            <View style={styles.footRow}>
              <Text style={styles.meta}>{item.farmName ?? "Area-wide"}</Text>
              <Text style={styles.meta}>{item.impactRadiusKm} km radius</Text>
            </View>
          </Card>
        )}
        ListFooterComponent={
          hasMore ? (
            <Button
              label="Load more"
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
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  safetyCard: { backgroundColor: colors.brand[50], borderColor: colors.brand[200] },
  safetyTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  list: { padding: spacing.base, gap: spacing.md },
  headRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  title: { color: colors.ink[900], flex: 1 },
  description: { color: colors.ink[700], marginTop: spacing.xs },
  footRow: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm },
  meta: { color: colors.ink[500], ...typography.caption },
  body: { color: colors.ink[700] },
  muted: { color: colors.ink[500], marginTop: spacing.xs },
});
