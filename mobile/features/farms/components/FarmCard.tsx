import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { SafetyBadge } from "@/ui/SafetyBadge";
import { Chip } from "@/ui/Chip";
import { colors, elevation, fonts, gradients, radius, spacing, typography } from "@/core/theme";
import { formatINR, type Farm } from "@khetyatra/shared";

/**
 * A farmstay card in the Explore list — photo-first.
 *
 * The hero photo (or a branded gradient monogram when the farm has none)
 * carries a scrim with the location pill, and the risk chip floats on top:
 * a guest must see the hazard picture before the price, not after it.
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
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const uri = farm.images?.[0];
  const showImage = !!uri && uri !== failedUri;
  const monogram = (farm.name ?? "").trim().charAt(0).toUpperCase() || "K";

  const card = (
    <View style={styles.card} testID={testID}>
      <View style={styles.media}>
        {showImage ? (
          <Image
            source={{ uri }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setFailedUri(uri)}
          />
        ) : (
          <LinearGradient
            colors={[...gradients.hero]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.image}
          >
            <Text style={styles.monogram}>{monogram}</Text>
          </LinearGradient>
        )}
        <LinearGradient colors={[...gradients.scrim]} style={styles.scrim} pointerEvents="none" />
        <View style={styles.badgeFloat}>
          {riskLevel != null ? (
            <SafetyBadge level={riskLevel as 0 | 1 | 2 | 3} size="sm" />
          ) : (
            <Chip label={t("farm.noRiskCheck")} />
          )}
        </View>
        <View style={styles.locationPill}>
          <Ionicons name="location" size={11} color="#FFFFFF" />
          <Text style={styles.locationText} numberOfLines={1}>
            {farm.location}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={[styles.name, typography.heading]} numberOfLines={1}>
          {farm.name}
        </Text>

        <View style={styles.metaRow}>
          <Chip label={t("farm.guests", { max: farm.maxGuests })} />
          <View style={styles.spacer} />
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatINR(farm.pricePerNight)}</Text>
            <Text style={[styles.perNight, typography.caption]}>{t("farm.perNight")}</Text>
          </View>
        </View>

        {onPress ? (
          <View style={styles.ctaRow}>
            <Text style={[styles.cta, typography.captionStrong]} onPress={onPress}>
              {t("farm.viewDetails")}
            </Text>
            <Ionicons name="arrow-forward" size={14} color={colors.brand[700]} />
          </View>
        ) : null}
      </View>
    </View>
  );

  if (!onPress) return card;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${farm.name}, ${farm.location}`}
      style={({ pressed }) => ({
        transform: [{ scale: pressed ? 0.98 : 1 }],
        opacity: pressed ? 0.95 : 1,
      })}
    >
      {card}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.ink[200],
    overflow: "hidden",
    ...elevation.card,
  },
  media: { height: 158, backgroundColor: colors.brand[900] },
  image: { flex: 1, alignItems: "center", justifyContent: "center" },
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: 84 },
  monogram: {
    fontFamily: fonts.serifBlack,
    fontSize: 64,
    color: "rgba(255,255,255,0.22)",
    lineHeight: 70,
  },
  badgeFloat: { position: "absolute", top: spacing.md, right: spacing.md },
  locationPill: {
    position: "absolute",
    left: spacing.md,
    bottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 22, 16, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    borderRadius: radius.pill,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    maxWidth: "78%",
  },
  locationText: { ...typography.caption, color: "#FFFFFF", fontSize: 12 },
  body: { padding: spacing.base, gap: spacing.sm },
  name: { color: colors.ink[900] },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  spacer: { flex: 1 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs },
  price: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink[900] },
  perNight: { color: colors.ink[500] },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xxs,
    alignSelf: "flex-start",
  },
  cta: { color: colors.brand[700] },
});
