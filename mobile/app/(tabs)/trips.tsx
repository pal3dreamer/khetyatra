import React, { useCallback } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { bookingService } from "@/features/booking/service";
import { Card, EmptyState, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";
import { formatDate, normalizeBooking } from "@khetyatra/shared";

export default function TripsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();

  const { data, isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["bookings"],
    queryFn: async () => (await bookingService.list()).map(normalizeBooking),
  });

  const onRefresh = useCallback(async () => {
    try {
      await refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("trips.refreshFailed"));
    }
  }, [refetch, toast, t]);

  const bookings = data ?? [];

  return (
    <Screen title={t("trips.title")} scroll={false}>
      <FlatList
        data={bookings}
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
              title={t("trips.loadError")}
              message={error instanceof ApiError ? error.message : t("trips.tryAgainMoment")}
              actionLabel={t("common.retry")}
              onAction={() => void refetch()}
            />
          ) : (
            <EmptyState
              title={t("trips.empty")}
              message={t("trips.emptyMessage")}
              actionLabel={t("home.title")}
              onAction={() => router.push("/")}
            />
          )
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/trips/${item.id}`)}>
            <Text style={[styles.name, typography.heading]}>{item.farmName}</Text>
            <Text style={[styles.location, typography.caption]}>{item.location}</Text>
            <View style={styles.row}>
              <Text style={[styles.dates, typography.body]}>
                {formatDate(item.checkIn)} → {formatDate(item.checkOut)}
              </Text>
              <Text style={[styles.guests, typography.caption]}>
                {t("trips.guests", { n: item.guests })}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.total, typography.bodyStrong]}>₹{item.total.toLocaleString("en-IN")}</Text>
              <Text style={[styles.status, typography.caption]}>
                {t(`trips.status.${item.status}`, { defaultValue: item.status })}
              </Text>
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.base, gap: spacing.md },
  name: { color: colors.ink[900] },
  location: { color: colors.ink[500] },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.sm },
  dates: { color: colors.ink[700] },
  guests: { color: colors.ink[500] },
  total: { color: colors.brand[800] },
  status: { color: colors.ink[500] },
});
