import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import "@/core/i18n";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatINR, type Quote } from "@khetyatra/shared";

/**
 * The order summary.
 *
 * The total shown here is the SERVER's `total_charged` — the exact amount
 * that becomes the Razorpay order. The client-side prediction is passed in
 * only so a mismatch can be surfaced (a stale price must never be charged
 * silently).
 */

export interface OrderSummaryProps {
  /** The server's authoritative quote. */
  quote: Quote & { nightlyRate?: number; maxGuests?: number; availableSeats?: number };
  nights: number;
  guests: number;
  checkIn?: string;
  checkOut?: string;
  /** Non-null when the client's own arithmetic disagrees with the server. */
  discrepancy?: { differs: boolean; delta: number } | null;
  cabFee?: number | null;
  testID?: string;
}

export function OrderSummary({
  quote,
  nights,
  guests,
  checkIn,
  checkOut,
  discrepancy,
  cabFee,
  testID,
}: OrderSummaryProps) {
  const { t } = useTranslation();
  const rows: Array<{ label: string; value: string; strong?: boolean }> = [
    {
      label: `${t("checkout.stay")} · ${t("checkout.nights", { count: nights })} × ${t("checkout.guests", {
        count: guests,
      })}`,
      value: formatINR(quote.stay),
    },
    { label: t("checkout.platformFee"), value: formatINR(quote.platformFee) },
  ];

  if (cabFee) {
    rows.push({ label: t("checkout.cabAddOn"), value: formatINR(cabFee) });
  }

  return (
    <View style={styles.card} testID={testID}>
      {checkIn && checkOut ? (
        <Text style={[styles.dates, typography.caption]}>
          {checkIn} → {checkOut}
        </Text>
      ) : null}

      {rows.map((row) => (
        <View key={row.label} style={styles.row}>
          <Text style={[styles.label, typography.body]}>{row.label}</Text>
          <Text style={[styles.value, typography.body]}>{row.value}</Text>
        </View>
      ))}

      <View style={[styles.row, styles.totalRow]}>
        <Text style={[styles.totalLabel, typography.heading]}>{t("checkout.totalPayable")}</Text>
        <Text style={[styles.totalValue, typography.title]} testID="order-total">
          {formatINR(quote.total)}
        </Text>
      </View>

      {discrepancy?.differs ? (
        <View style={styles.warning} accessibilityLiveRegion="polite">
          <Text style={[styles.warningText, typography.caption]}>
            {t("checkout.priceChanged")}
          </Text>
        </View>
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
    gap: spacing.sm,
  },
  dates: { color: colors.ink[500] },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  label: { color: colors.ink[700], flex: 1 },
  value: { color: colors.ink[900] },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.ink[100], paddingTop: spacing.sm, marginTop: spacing.xs },
  totalLabel: { color: colors.ink[900] },
  totalValue: { color: colors.brand[800] },
  warning: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.xs,
  },
  warningText: { color: colors.warning },
});
