import React, { useCallback } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { warningService } from "@/features/farms/service";
import { Card, Chip, EmptyState, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";

const SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;

export default function AlertsScreen() {
  const { t } = useTranslation();
  const toast = useToast();
  const [severity, setSeverity] = React.useState<string | undefined>(undefined);

  const { data, isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["warnings", { severity }],
    queryFn: () => warningService.list("Active"),
  });

  const onRefresh = useCallback(async () => {
    try {
      await refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not refresh alerts.");
    }
  }, [refetch, toast]);

  const warnings = (data ?? []).filter((w) => !severity || w.severity === severity);

  return (
    <Screen title={t("alerts.title")} subtitle="Active hazard warnings near your stays" scroll={false}>
      <View style={styles.chips}>
        <Chip label="All" selected={!severity} onPress={() => setSeverity(undefined)} tone="brand" />
        {SEVERITIES.map((s) => (
          <Chip
            key={s}
            label={s}
            selected={severity === s}
            onPress={() => setSeverity(severity === s ? undefined : s)}
            tone={s === "Critical" || s === "High" ? "danger" : "warning"}
          />
        ))}
      </View>

      <FlatList
        data={warnings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.brand[700]} />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.list}>
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
            </View>
          ) : error ? (
            <EmptyState
              title="Could not load alerts"
              message={error instanceof ApiError ? error.message : "Please try again."}
              actionLabel="Try again"
              onAction={() => void refetch()}
            />
          ) : (
            <EmptyState title={t("alerts.empty")} message="We will notify you as soon as that changes." />
          )
        }
        renderItem={({ item }) => (
          <Card>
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
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  list: { padding: spacing.base, gap: spacing.md },
  headRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  title: { color: colors.ink[900], flex: 1 },
  description: { color: colors.ink[700], marginTop: spacing.xs },
  footRow: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm },
  meta: { color: colors.ink[500], ...typography.caption },
});
