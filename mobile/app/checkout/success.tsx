import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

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
  const { bookingId, bookingCode } = useLocalSearchParams<{
    bookingId: string;
    bookingCode?: string;
  }>();
  const router = useRouter();

  return (
    <Screen title="You're booked">
      <View style={styles.badge}>
        <Text style={styles.badgeGlyph}>✓</Text>
      </View>

      <Card>
        <Text style={[styles.title, typography.heading]}>
          {bookingCode ? `Booking ${bookingCode}` : "Your booking is confirmed"}
        </Text>
        <Text style={[styles.body, typography.body]}>
          Your payment is held safely in escrow. It is released to the host only after you check in
          safely — and refunded in full if an official Orange or Red alert covers your stay.
        </Text>
      </Card>

      <PushPriming context="booking" />

      <Button
        label="View my trips"
        onPress={() => router.replace(`/trips/${bookingId}`)}
        fullWidth
        testID="view-trips"
      />
      <Button
        label="Back to explore"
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
