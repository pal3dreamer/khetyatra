import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import { useTranslation } from "react-i18next";

import { farmService } from "@/features/farms/service";
import { FarmCard } from "@/features/farms/components/FarmCard";
import { Button, Chip, EmptyState, Field, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, radius, spacing, typography } from "@/core/theme";
import { GlassHero } from "@/ui/GlassHero";
import { STATES, todayISO } from "@khetyatra/shared";
import { humanError } from "@/core/errors";

/**
 * Explore — the farmstay catalogue.
 *
 * Search and filters run against the CS-D endpoints; the risk chip on each
 * card is the farm's overall level for the selected date.
 */
export default function ExploreScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const [submitted, setSubmitted] = useState("");
  const [state, setState] = useState<string | undefined>(undefined);
  const [near, setNear] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [date, setDate] = useState(todayISO());
  const dateLocale = i18n.language === "hi" ? "hi-IN" : "en-IN";
  const dateOptions = useMemo(() => {
    const today = new Date(`${todayISO()}T00:00:00Z`);
    return [0, 1, 2, 6].map((offset) => {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() + offset);
      return {
        iso: d.toISOString().slice(0, 10),
        isToday: offset === 0,
        label: d.toLocaleDateString(dateLocale, {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }),
      };
    });
  }, [dateLocale]);
  const selectedDate = dateOptions.find((day) => day.iso === date);
  const filterSummary = [
    state ?? t("home.allStates"),
    ...(near ? [t("home.nearMeActive")] : []),
    selectedDate?.isToday ? t("home.today") : (selectedDate?.label ?? date),
  ].join(" · ");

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
      toast.error(humanError(err, t, "home.refreshFailed"));
    }
  }, [refetch, toast, t]);

  const onUseMyLocation = useCallback(async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        toast.error(t("home.locationPermission"));
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      setNear({ lat: latitude, lng: longitude });
      toast.success(t("home.locationFound"));
    } catch (err) {
      toast.error(humanError(err, t, "home.locationFailed"));
    } finally {
      setLocating(false);
    }
  }, [toast, t]);

  return (
    <Screen scroll={false} contentStyle={styles.screen}>
      <FlatList
        data={farms}
        keyExtractor={(item) => item.slug || String(item.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <GlassHero
              icon="compass-outline"
              title={t("home.title")}
              subtitle={t("home.subtitle")}
            />
            <View style={styles.toolbar}>
              <View
                style={[styles.search, (width < 350 || fontScale > 1.3) && styles.stackedSearch]}
              >
                <Field
                  label={t("home.search")}
                  placeholder={t("home.searchHint")}
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={onSearch}
                  returnKeyType="search"
                  autoCorrect={false}
                  containerStyle={styles.field}
                  testID="explore-search"
                />
                <Button
                  label={t("home.search")}
                  onPress={onSearch}
                  testID="explore-search-button"
                />
              </View>
              <Button
                label={t("home.filters")}
                variant="secondary"
                icon={<Ionicons name="options-outline" size={19} color={colors.brand[700]} />}
                onPress={() => setFiltersOpen(true)}
                testID="explore-filters"
              />
              <Text style={styles.filterSummary}>{filterSummary}</Text>
            </View>
          </View>
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.brand[700]}
            colors={[colors.brand[700]]}
          />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.list}>
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </View>
          ) : error ? (
            <EmptyState
              title={t("home.loadError")}
              message={humanError(error, t, "common.pleaseTryAgain")}
              actionLabel={t("common.retry")}
              onAction={() => void refetch()}
            />
          ) : (
            <EmptyState
              title={t("home.noMatches")}
              message={t("home.noMatchesHint")}
              actionLabel={t("home.clearFilters")}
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
      <Modal visible={filtersOpen} transparent onRequestClose={() => setFiltersOpen(false)}>
        <SafeAreaView style={styles.overlay} accessibilityViewIsModal>
          <View style={styles.sheet}>
            <ScrollView
              contentContainerStyle={styles.sheetContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.sheetTitle} accessibilityRole="header">
                {t("home.filters")}
              </Text>
              <View style={styles.chips}>
                <Chip
                  label={t("home.allStates")}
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
                  label={near ? t("home.nearMeActive") : t("home.nearMe")}
                  selected={!!near}
                  onPress={() => (near ? setNear(null) : void onUseMyLocation())}
                  tone="brand"
                />
                {locating ? <Text style={styles.locating}>{t("home.locating")}</Text> : null}
              </View>

              <View style={styles.dateSection}>
                <Text style={styles.dateLabel}>{t("home.checkRiskFor")}</Text>
                <View style={styles.chips}>
                  {dateOptions.map((option) => (
                    <Chip
                      key={option.iso}
                      label={option.isToday ? t("home.today") : option.label}
                      selected={date === option.iso}
                      onPress={() => setDate(option.iso)}
                    />
                  ))}
                </View>
              </View>
            </ScrollView>
            <View style={styles.sheetFooter}>
              <Button
                label={t("home.showFarmstays")}
                onPress={() => setFiltersOpen(false)}
                fullWidth
              />
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  stackedSearch: { flexDirection: "column", alignItems: "stretch" },
  field: { flexGrow: 1, flexShrink: 1, marginBottom: 0 },
  header: { gap: spacing.md },
  screen: { paddingBottom: 0 },
  toolbar: {
    borderRadius: radius.xl,
    backgroundColor: colors.glass.panel,
    borderColor: colors.ink[200],
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  filterSummary: { ...typography.caption, color: colors.ink[500], textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center" },
  locating: { color: colors.ink[500], ...typography.caption },
  dateSection: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.ink[200],
    paddingTop: spacing.base,
  },
  dateLabel: { color: colors.brand[700], ...typography.overline, marginRight: spacing.xs },
  list: { gap: spacing.md, paddingBottom: spacing.xl },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay },
  sheet: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    maxHeight: "94%",
    backgroundColor: colors.ink[50],
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    flexShrink: 1,
  },
  sheetTitle: { ...typography.title, color: colors.ink[900] },
  sheetContent: { gap: spacing.lg, padding: spacing.lg },
  sheetFooter: { padding: spacing.base, borderTopWidth: 1, borderTopColor: colors.ink[200] },
});
