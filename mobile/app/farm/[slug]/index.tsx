import React, { useMemo, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { farmService } from "@/features/farms/service";
import { RiskCard } from "@/features/farms/components/RiskCard";
import { Button, Card, Chip, EmptyState, Screen, Skeleton } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatINR, todayISO } from "@khetyatra/shared";

/**
 * Farm detail — gallery, safety bar, the multi-hazard risk card, amenities and
 * the host. The risk card is the first thing on the screen: a guest must see
 * the hazard picture before the price.
 */
export default function FarmDetailScreen() {
  const { t } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const toast = useToast();
  const [date, setDate] = useState(todayISO());

  const farmQuery = useQuery({
    queryKey: ["farm", slug],
    queryFn: () => farmService.detail(String(slug)),
    enabled: !!slug,
  });

  const riskQuery = useQuery({
    queryKey: ["farm", slug, "risk", date],
    queryFn: () => farmService.risk(String(slug), date),
    enabled: !!slug,
  });

  const farm = farmQuery.data;
  const risk = riskQuery.data;

  const hazardCount = useMemo(() => {
    if (!risk?.hazards) return 0;
    return Object.values(risk.hazards).filter((h: any) => h && h.level >= 2).length;
  }, [risk]);

  const datePills = useMemo(() => {
    const today = new Date(`${todayISO()}T00:00:00Z`);
    return [0, 1, 2, 3, 6, 13].map((offset) => {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() + offset);
      const iso = d.toISOString().slice(0, 10);
      return { iso, label: offset === 0 ? t("farm.today") : d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }) };
    });
  }, [t]);

  if (farmQuery.isLoading) {
    return (
      <Screen>
        <Skeleton height={220} />
        <Skeleton height={24} width="70%" />
        <Skeleton height={16} width="50%" />
      </Screen>
    );
  }

  if (farmQuery.error || !farm) {
    return (
      <Screen>
        <EmptyState
          title={t("farm.loadErrorTitle")}
          message={farmQuery.error instanceof ApiError ? farmQuery.error.message : t("farm.loadErrorMessage")}
          actionLabel={t("common.retry")}
          onAction={() => void farmQuery.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.gallery}>
          {farm.images?.[0] ? (
            <Image source={{ uri: farm.images[0] }} style={styles.image} accessibilityIgnoresInvertColors />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]} />
          )}
        </View>

        <View style={styles.headerBlock}>
          <Text style={[styles.name, typography.title]}>{farm.name}</Text>
          <Text style={[styles.location, typography.body]}>{farm.location}</Text>
          <View style={styles.priceRow}>
            <Text style={[styles.price, typography.heading]}>{formatINR(farm.pricePerNight)}</Text>
            <Text style={[styles.perNight, typography.caption]}>{t("farm.perNight")}</Text>
            <View style={styles.spacer} />
            <Chip label={t("farm.guestsMax", { max: farm.maxGuests })} />
          </View>
        </View>

        {/* Date pills — the risk is date-specific, so the guest picks first. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {datePills.map((pill) => (
            <Chip
              key={pill.iso}
              label={pill.label}
              selected={date === pill.iso}
              onPress={() => setDate(pill.iso)}
              tone="brand"
            />
          ))}
        </ScrollView>

        {riskQuery.isLoading ? (
          <Skeleton height={180} />
        ) : risk ? (
          <RiskCard
            overallLevel={risk.overall_level}
            overallName={risk.overall_level_name}
            confidence={risk.overall_confidence}
            hazards={risk.hazards}
            disclaimer={risk.disclaimer}
            canRebookOrCancel={risk.can_rebook_or_cancel}
            horizonLabel={risk.horizon_label}
            testID="risk-card"
          />
        ) : (
          <Card>
            <Text style={[styles.body, typography.body]}>{t("farm.hazardBody")}</Text>
          </Card>
        )}

        {hazardCount > 0 ? (
          <View style={styles.safetyBar}>
            <Text style={[styles.safetyBarText, typography.captionStrong]}>
              {t(hazardCount === 1 ? "farm.safetyBarOne" : "farm.safetyBarMany", {
                n: hazardCount,
                level: t("risk.levelNames.orange"),
              })}
            </Text>
          </View>
        ) : null}

        {farm.summary ? (
          <Card>
            <Text style={[styles.body, typography.body]}>{farm.summary}</Text>
          </Card>
        ) : null}

        {farm.amenities?.length ? (
          <Card>
            <Text style={[styles.sectionTitle, typography.heading]}>{t("farm.amenities")}</Text>
            <View style={styles.amenities}>
              {farm.amenities.map((a) => (
                <Chip key={a} label={a} />
              ))}
            </View>
          </Card>
        ) : null}

        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("farm.yourHost")}</Text>
          <Text style={[styles.body, typography.body]}>{farm.host}</Text>
          {farm.emergencyContact ? (
            <Text style={[styles.muted, typography.caption]}>
              {t("farm.emergencyContact", { number: farm.emergencyContact })}
            </Text>
          ) : null}
          {farm.regionalGuidelines ? (
            <Text style={[styles.muted, typography.caption]}>{farm.regionalGuidelines}</Text>
          ) : null}
        </Card>

        <View style={styles.actions}>
          <Button
            label={t("farm.chooseDates")}
            onPress={() => {
              if (!farm.id) {
                toast.error(t("farm.cannotBook"));
                return;
              }
              router.push({
                pathname: "/farm/[slug]/dates",
                params: { slug: farm.slug, date },
              });
            }}
            fullWidth
            testID="choose-dates"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.base, gap: spacing.base, paddingBottom: spacing.xxl },
  gallery: { borderRadius: radius.lg, overflow: "hidden" },
  image: { width: "100%", height: 220, backgroundColor: colors.ink[100] },
  imagePlaceholder: { backgroundColor: colors.ink[100] },
  headerBlock: { gap: spacing.xxs },
  name: { color: colors.ink[900] },
  location: { color: colors.ink[500] },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs, marginTop: spacing.xs },
  price: { color: colors.brand[800] },
  perNight: { color: colors.ink[500] },
  spacer: { flex: 1 },
  pills: { gap: spacing.sm, paddingVertical: spacing.xs },
  safetyBar: {
    backgroundColor: colors.risk.orangeBg,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  safetyBarText: { color: colors.risk.orange },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
  body: { color: colors.ink[700] },
  muted: { color: colors.ink[500], marginTop: spacing.xs },
  amenities: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  actions: { marginTop: spacing.sm },
});
