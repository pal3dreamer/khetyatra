import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";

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

/**
 * Checkout.
 *
 * The server quote is what gets charged. The client's own arithmetic is
 * computed only to *detect* a stale price — if they disagree, the server's
 * number wins and the guest is told the price changed.
 */
export default function CheckoutScreen() {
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
    toast.error("Your 15-minute hold expired. Please choose your dates again.");
  }, [toast]);

  const cabValid = !cabPickup.trim() || /^\d{6}$/.test(cabPincode.trim());

  const onPay = async () => {
    if (!orderQuery.data || !farmQuery.data?.id) return;
    if (!cabValid) {
      setPayError("The pincode must be 6 digits.");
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
        name: "Khetyatra",
        description: `Farmstay booking ${bookingCode ?? ""}`.trim(),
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
        toast.error("Payment cancelled. Your seats are still held until the timer runs out.");
      } else {
        setPayError(err?.message ?? "The payment could not be completed.");
      }
    } finally {
      setPaying(false);
    }
  };

  if (expired) {
    return (
      <Screen title="Your hold expired">
        <EmptyState
          title="This hold has expired"
          message="The 15-minute payment window closed, so the seats were released. Pick your dates again — availability is checked live."
          actionLabel="Choose new dates"
          onAction={() => router.replace(`/farm/${farmSlug}/dates`)}
        />
      </Screen>
    );
  }

  if (!quote) {
    return (
      <Screen title="Checkout">
        <Card>
          <Text style={[styles.body, typography.body]}>
            {orderQuery.error instanceof ApiError
              ? orderQuery.error.message
              : "Preparing your order…"}
          </Text>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title="Checkout" subtitle={bookingCode ? `Booking ${bookingCode}` : undefined}>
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
        <Text style={[styles.sectionTitle, typography.heading]}>Cab add-on (optional)</Text>
        <Field
          label="Pickup location"
          value={cabPickup}
          onChangeText={setCabPickup}
          placeholder="e.g. Dehradun railway station"
        />
        <Field
          label="Pincode"
          value={cabPincode}
          onChangeText={setCabPincode}
          placeholder="6 digits"
          keyboardType="number-pad"
          maxLength={6}
          error={!cabValid ? "Enter a 6-digit pincode." : null}
        />
      </Card>

      {payError ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={[styles.errorText, typography.caption]}>{payError}</Text>
        </View>
      ) : null}

      <Button
        label={paying ? "Opening payment…" : "Pay and confirm"}
        onPress={onPay}
        loading={paying}
        disabled={!cabValid}
        fullWidth
        testID="pay-now"
      />
      <Text style={[styles.footnote, typography.caption]}>
        Your payment is held in escrow and released to the host only after you check in safely.
      </Text>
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
