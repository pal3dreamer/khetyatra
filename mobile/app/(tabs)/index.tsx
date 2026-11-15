import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import * as Location from "expo-location";

import { farmService } from "@/features/farms/service";
import { FarmCard } from "@/features/farms/components/FarmCard";
import { Button, Chip, EmptyState, Field, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";
import { STATES, todayISO } from "@khetyatra/shared";
import { ApiError } from "@/core/api";

/**
 * Explore — the farmstay catalogue.
 *
 * Search and filters run against the CS-D endpoints; the risk chip on each
 * card is the farm's overall level for the selected date.
 */
export default function ExploreScreen() {
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [state, setState] = useState<string | undefined>(undefined);
  const [near, setNear] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [date, setDate] = useState(todayISO());
  const dateOptions = useMemo(() => {
    const today = new Date(`${todayISO()}T00:00:00Z`);
    return [0, 1, 2, 6].map((offset) => {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() + offset);
      return {
        iso: d.toISOString().slice(0, 10),
        label:
          offset === 0
            ? "Today"
            : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
      };
    });
  }, []);

  const { data, isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["farms", { q: submitted, state, near }],
    queryFn: () =>
      farmService.list({
        q: submitted || undefined,
        state,
        near_lat: near?.lat,
        near_lng: near?.lng,
        radius_km: near ? 50 : undefined,
        limit: 20,
      }),
  });

  const farms = useMemo(() => data?.items ?? [], [data]);

  // The risk chip per card — one request per visible farm, cached by TanStack.
  const riskQuery = useQuery({
    queryKey: ["farms", "risk", date, farms.map((f) => f.slug)],
    queryFn: async () => {
      const entries = await Promise.all(
        farms.map(async (farm) => {
          try {
            const risk = await farmService.risk(farm.slug, date);
            return [farm.slug, risk?.overall_level ?? null] as const;
          } catch {
            return [farm.slug, null] as const;
          }
        })
      );
      return Object.fromEntries(entries);
    },
    enabled: farms.length > 0,
    staleTime: 5 * 60_000,
  });

  const onSearch = () => setSubmitted(query.trim());

  const onRefresh = useCallback(async () => {
    try {
      await refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not refresh the list.");
    }
  }, [refetch, toast]);

  const onUseMyLocation = useCallback(async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        toast.error("Location permission is needed to search near you.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      setNear({ lat: latitude, lng: longitude });
      toast.success("Showing farmstays near you.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not read your location.");
    } finally {
      setLocating(false);
    }
  }, [toast]);

  return (
    <Screen
      title="Explore farmstays"
      subtitle="Verified agritourism stays across the Himalaya and beyond"
      scroll={false}
    >
      <View style={styles.search}>
        <Field
          label="Search"
          placeholder="Name, place or keyword"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={onSearch}
          returnKeyType="search"
          autoCorrect={false}
          containerStyle={styles.field}
          testID="explore-search"
        />
        <Button label="Search" onPress={onSearch} style={styles.searchButton} testID="explore-search-button" />
      </View>

      <View style={styles.chips}>
        <Chip
          label="All states"
          selected={!state}
          onPress={() => setState(undefined)}
          tone="brand"
        />
        {STATES.map((s) => (
          <Chip
            key={s}
            label={s}
            selected={state === s}
            onPress={() => setState(state === s ? undefined : s)}
          />
        ))}
        <Chip
          label={near ? "Near me ✓" : "Near me"}
          selected={!!near}
          onPress={() => (near ? setNear(null) : void onUseMyLocation())}
          tone="brand"
        />
        {locating ? <Text style={styles.locating}>Finding you…</Text> : null}
      </View>

      <View style={styles.dateRow}>
        <Text style={styles.dateLabel}>Check risk for</Text>
        {dateOptions.map((option) => (
          <Chip
            key={option.iso}
            label={option.label}
            selected={date === option.iso}
            onPress={() => setDate(option.iso)}
          />
        ))}
      </View>

      <FlatList
        data={farms}
        keyExtractor={(item) => item.slug || String(item.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.brand[700]}
          />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.list}>
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
            </View>
          ) : error ? (
            <EmptyState
              title="Could not load farmstays"
              message={error instanceof ApiError ? error.message : "Please try again."}
              actionLabel="Try again"
              onAction={() => void refetch()}
            />
          ) : (
            <EmptyState
              title="No farmstays match"
              message="Try a different search or clear the filters."
              actionLabel="Clear filters"
              onAction={() => {
                setQuery("");
                setSubmitted("");
                setState(undefined);
                setNear(null);
              }}
            />
          )
        }
        renderItem={({ item }) => (
          <FarmCard
            farm={item}
            riskLevel={riskQuery.data?.[item.slug] ?? null}
            onPress={() => router.push(`/farm/${item.slug}`)}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  field: { flex: 1, marginBottom: 0 },
  searchButton: { marginBottom: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center" },
  locating: { color: colors.ink[500], ...typography.caption },
  dateRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  dateLabel: { color: colors.ink[500], ...typography.caption },
  list: { padding: spacing.base, gap: spacing.md },
});
