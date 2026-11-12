import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { farmService } from "@/features/farms/service";
import { Button, Card, Chip, EmptyState, Field, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";
import { STATES } from "@khetyatra/shared";
import { ApiError } from "@/core/api";

/**
 * Explore — the farmstay catalogue.
 *
 * Phase 2 ships the list + keyword search against the CS-D endpoints; the
 * filter sheet and near-me search arrive in Phase 3.
 */
export default function ExploreScreen() {
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<string | undefined>(undefined);
  const [submitted, setSubmitted] = useState("");

  const { data, isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["farms", { q: submitted, state }],
    queryFn: () => farmService.list({ q: submitted || undefined, state, limit: 20 }),
  });

  const farms = useMemo(() => data?.items ?? [], [data]);

  const onSearch = () => setSubmitted(query.trim());

  const onRefresh = async () => {
    try {
      await refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not refresh the list.");
    }
  };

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
        />
        <Button label="Search" onPress={onSearch} style={styles.searchButton} />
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
      </View>

      <FlatList
        data={farms}
        keyExtractor={(item) => item.slug || String(item.id)}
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
              }}
            />
          )
        }
        renderItem={({ item }) => (
          <Card
            padded={false}
            onPress={() => router.push(`/farm/${item.slug}`)}
            style={styles.card}
          >
            <View style={styles.cardBody}>
              <Text style={[styles.name, typography.heading]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.location, typography.caption]} numberOfLines={1}>
                {item.location}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={[styles.price, typography.bodyStrong]}>₹{item.pricePerNight.toLocaleString("en-IN")}</Text>
                <Text style={[styles.perNight, typography.caption]}>per night</Text>
                <View style={styles.spacer} />
                <Chip label={`${item.maxGuests} guests`} />
              </View>
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  field: { flex: 1, marginBottom: 0 },
  searchButton: { marginBottom: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  list: { padding: spacing.base, gap: spacing.md },
  card: { overflow: "hidden" },
  cardBody: { padding: spacing.base, gap: spacing.xxs },
  name: { color: colors.ink[900] },
  location: { color: colors.ink[500] },
  cardFooter: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs, marginTop: spacing.sm },
  price: { color: colors.brand[800] },
  perNight: { color: colors.ink[500] },
  spacer: { flex: 1 },
});
