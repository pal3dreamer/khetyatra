import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SafetyBadge } from "@/ui/SafetyBadge";
import { Chip } from "@/ui/Chip";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatINR, type Farm } from "@khetyatra/shared";

/**
 * A farmstay card in the Explore list.
 *
 * The risk chip is the first thing after the name: a guest must see the
 * hazard picture before the price, not after it.
 */
export interface FarmCardProps {
  farm: Farm;
  /** Risk level for the currently selected date, when known. */
  riskLevel?: number | null;
  onPress?: () => void;
  testID?: string;
}

export function FarmCard({ farm, riskLevel, onPress, testID }: FarmCardProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.card} testID={testID}>
      <Text style={[styles.name, typography.heading]} numberOfLines={1}>
        {farm.name}
      </Text>
      <Text style={[styles.location, typography.caption]} numberOfLines={1}>
        {farm.location}
      </Text>

      <View style={styles.metaRow}>
        {riskLevel != null ? (
          <SafetyBadge level={riskLevel as 0 | 1 | 2 | 3} size="sm" />
        ) : (
          <Chip label={t("farm.noRiskCheck")} />
        )}
        <View style={styles.spacer} />
        <Chip label={t("farm.guests", { max: farm.maxGuests })} />
      </View>

      <View style={styles.priceRow}>
        <Text style={[styles.price, typography.bodyStrong]}>{formatINR(farm.pricePerNight)}</Text>
        <Text style={[styles.perNight, typography.caption]}>{t("farm.perNight")}</Text>
      </View>

      {onPress ? (
        <Text style={[styles.cta, typography.captionStrong]} onPress={onPress}>
          {t("farm.viewDetails")}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.base,
    gap: spacing.xxs,
  },
  name: { color: colors.ink[900] },
  location: { color: colors.ink[500] },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  spacer: { flex: 1 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs, marginTop: spacing.sm },
  price: { color: colors.brand[800] },
  perNight: { color: colors.ink[500] },
  cta: { color: colors.brand[700], marginTop: spacing.sm },
});
