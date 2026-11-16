import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { bookingService } from "@/features/booking/service";
import { farmService } from "@/features/farms/service";
import { openRazorpayCheckout, rupeesToPaise } from "@/features/payments/razorpay";
import { HoldCountdown } from "@/ui/HoldCountdown";
import { OrderSummary } from "@/ui/OrderSummary";
import { Button, Card, EmptyState, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";
import { fromServerQuote, pricingDiscrepancy, quote as predictQuote } from "@khetyatra/shared";
import { humanError } from "@/core/errors";

/**
 * Checkout.
 *
 * The server quote is what gets charged. The client's own arithmetic is
 * computed only to *detect* a stale price — if they disagree, the server's
 * number wins and the guest is told the price changed.
 */
export default function CheckoutScreen() {
  const { t } = useTranslation();
  const {
    bookingId,
    bookingCode,
    farmSlug,
    checkIn,
    checkOut,
    guests,
    holdExpiresAt,
  } = useLocalSearchParams<{
    bookingId: string;
    bookingCode?: string;
    farmSlug: string;
    checkIn: string;
    checkOut: string;
    guests: string;
    holdExpiresAt: string;
  }>();

  const router = useRouter();
  const toast = useToast();

  const [cabPickup, setCabPickup] = useState("");
  const [cabPincode, setCabPincode] = useState("");
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [expired, setExpired] = useState(false);

  const guestCount = Number(guests ?? 1);

  const farmQuery = useQuery({
    queryKey: ["farm", farmSlug],
    queryFn: () => farmService.detail(farmSlug),
    enabled: !!farmSlug,
  });

  // The order is created server-side so the amount is authoritative.
  const orderQuery = useQuery({
    queryKey: ["booking", "order", farmSlug, checkIn, checkOut, guestCount],
    queryFn: () =>
      bookingService.createOrder({
        farm_id: farmQuery.data?.id as number,
        stay_start_date: checkIn,
        stay_end_date: checkOut,
        total_guests: guestCount,
      }),
    enabled: !!(farmQuery.data?.id && checkIn && checkOut),
    retry: false,
  });

  const quote = useMemo(
    () => (orderQuery.data ? fromServerQuote(orderQuery.data.quote) : null),
    [orderQuery.data]
  );

  const discrepancy = useMemo(() => {
    if (!quote || !farmQuery.data) return null;
    const predicted = predictQuote(farmQuery.data.pricePerNight, quote.nights, guestCount);
    return pricingDiscrepancy(quote.total, predicted);
  }, [quote, farmQuery.data, guestCount]);

  const onExpired = useCallback(() => {
    setExpired(true);
    toast.error(t("checkout.holdExpiredToast"));
  }, [toast, t]);

  const cabValid = !cabPickup.trim() || /^\d{6}$/.test(cabPincode.trim());

  const onPay = async () => {
    if (!orderQuery.data || !farmQuery.data?.id) return;
    if (!cabValid) {
      setPayError(t("checkout.pincodeInvalid"));
      return;
    }
    setPayError(null);
    setPaying(true);
    try {
      const result = await openRazorpayCheckout({
        key: orderQuery.data.key_id,
        order_id: orderQuery.data.order_id,
        amount: rupeesToPaise(orderQuery.data.amount),
        currency: orderQuery.data.currency,
        name: t("common.appName"),
        description: t("checkout.paymentDescription", { code: bookingCode ?? "" }).trim(),
        notes: { booking_id: bookingId ?? "" },
        prefill: {
          contact: farmQuery.data?.host ? undefined : undefined,
        },
      });

      await bookingService.verifyPayment({
        farm_id: farmQuery.data.id,
        stay_start_date: checkIn,
        stay_end_date: checkOut,
        total_guests: guestCount,
        razorpay_order_id: result.razorpay_order_id,
        razorpay_payment_id: result.razorpay_payment_id,
        razorpay_signature: result.razorpay_signature,
        cab: cabPickup.trim()
          ? { pickup_location: cabPickup.trim(), pincode: cabPincode.trim() }
          : null,
      });

      router.replace({
        pathname: "/checkout/success",
        params: { bookingId: bookingId ?? "", bookingCode: bookingCode ?? "" },
      });
    } catch (err: any) {
      if (err?.message === "checkout_cancelled") {
        toast.error(t("checkout.paymentCancelled"));
      } else {
        setPayError(err?.message ?? t("checkout.paymentFailed"));
      }
    } finally {
      setPaying(false);
    }
  };

  if (expired) {
    return (
      <Screen title={t("checkout.holdExpiredTitle")}>
        <EmptyState
          title={t("checkout.holdExpiredCardTitle")}
          message={t("checkout.holdExpiredMessage")}
          actionLabel={t("dates.chooseNewDates")}
          onAction={() => router.replace(`/farm/${farmSlug}/dates`)}
        />
      </Screen>
    );
  }

  if (!quote) {
    return (
      <Screen title={t("checkout.title")}>
        <Card>
          <Text style={[styles.body, typography.body]}>
            {orderQuery.error instanceof ApiError
              ? humanError(orderQuery.error, t)
              : t("checkout.preparing")}
          </Text>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      title={t("checkout.title")}
      subtitle={bookingCode ? t("checkout.bookingCode", { code: bookingCode }) : undefined}
    >
      {holdExpiresAt ? (
        <HoldCountdown expiresAt={holdExpiresAt} onExpired={onExpired} testID="hold-countdown" />
      ) : null}

      <OrderSummary
        quote={quote}
        nights={quote.nights}
        guests={guestCount}
        checkIn={checkIn}
        checkOut={checkOut}
        discrepancy={discrepancy}
        testID="order-summary"
      />

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>{t("checkout.cabAddon")}</Text>
        <Field
          label={t("checkout.pickupLocation")}
          value={cabPickup}
          onChangeText={setCabPickup}
          placeholder={t("checkout.pickupPlaceholder")}
        />
        <Field
          label={t("checkout.pincode")}
          value={cabPincode}
          onChangeText={setCabPincode}
          placeholder={t("checkout.pincodePlaceholder")}
          keyboardType="number-pad"
          maxLength={6}
          error={!cabValid ? t("checkout.pincodeError") : null}
        />
      </Card>

      {payError ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={[styles.errorText, typography.caption]}>{payError}</Text>
        </View>
      ) : null}

      <Button
        label={paying ? t("checkout.openingPayment") : t("checkout.payAndConfirm")}
        onPress={onPay}
        loading={paying}
        disabled={!cabValid}
        fullWidth
        testID="pay-now"
      />
      <Text style={[styles.footnote, typography.caption]}>{t("checkout.escrowFootnote")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: colors.ink[700] },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.md },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: { color: colors.danger },
  footnote: { color: colors.ink[500], textAlign: "center" },
});
