import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { Button, Card, Screen } from "@/ui";
import { PushPriming } from "@/features/push/PushPriming";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * Payment success.
 *
 * The booking already exists (it was created by the verify call) — this
 * screen only confirms it and points the guest at their trips.
 */
export default function CheckoutSuccessScreen() {
  const { t } = useTranslation();
  const { bookingId, bookingCode } = useLocalSearchParams<{
    bookingId: string;
    bookingCode?: string;
  }>();
  const router = useRouter();

  return (
    <Screen title={t("checkout.bookedTitle")}>
      <View style={styles.badge}>
        <Text style={styles.badgeGlyph}>✓</Text>
      </View>

      <Card>
        <Text style={[styles.title, typography.heading]}>
          {bookingCode ? t("checkout.bookingCode", { code: bookingCode }) : t("checkout.confirmedTitle")}
        </Text>
        <Text style={[styles.body, typography.body]}>{t("checkout.successBody")}</Text>
      </Card>

      <PushPriming context="booking" />

      <Button
        label={t("checkout.viewTrips")}
        onPress={() => router.replace(`/trips/${bookingId}`)}
        fullWidth
        testID="view-trips"
      />
      <Button
        label={t("checkout.backToExplore")}
        variant="ghost"
        onPress={() => router.replace("/")}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: "center", paddingVertical: spacing.base },
  badgeGlyph: {
    fontSize: 40,
    lineHeight: 48,
    color: colors.success,
    backgroundColor: colors.successBg,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    overflow: "hidden",
  },
  title: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700] },
});
