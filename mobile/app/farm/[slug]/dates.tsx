import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";

import { farmService } from "@/features/farms/service";
import { bookingService } from "@/features/booking/service";
import { MonthCalendar } from "@/features/booking/components/MonthCalendar";
import { GuestStepper } from "@/features/booking/components/GuestStepper";
import { Button, Card, EmptyState, Screen, Skeleton } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";
import { bookingNights, formatINR, quote as predictQuote, todayISO } from "@khetyatra/shared";

/**
 * Dates → hold.
 *
 * The guest picks two dates and a guest count; the app shows the server's
 * quote and then secures a 15-minute hold. The seat limit comes from the
 * server, so the stepper can never offer a seat that does not exist.
 */
export default function DatesScreen() {
  const { slug, date } = useLocalSearchParams<{ slug: string; date?: string }>();
  const router = useRouter();
  const toast = useToast();

  const [month, setMonth] = useState(() => (date ?? todayISO()).slice(0, 7));
  const [checkIn, setCheckIn] = useState<string | null>(date ?? null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [guests, setGuests] = useState(1);
  const [holding, setHolding] = useState(false);

  const farmQuery = useQuery({
    queryKey: ["farm", slug],
    queryFn: () => farmService.detail(String(slug)),
    enabled: !!slug,
  });

  const calendarQuery = useQuery({
    queryKey: ["farm", slug, "availability", month],
    queryFn: () => farmService.availabilityMonth(String(slug), month),
    enabled: !!slug,
  });

  const onSelectDay = useCallback(
    (selected: string) => {
      if (!checkIn || (checkIn && checkOut)) {
        setCheckIn(selected);
        setCheckOut(null);
        return;
      }
      if (selected <= checkIn) {
        setCheckIn(selected);
        setCheckOut(null);
        return;
      }
      setCheckOut(selected);
    },
    [checkIn, checkOut]
  );

  const shiftMonth = useCallback(
    (delta: number) => {
      const base = new Date(`${month}-01T00:00:00Z`);
      base.setUTCMonth(base.getUTCMonth() + delta);
      setMonth(base.toISOString().slice(0, 7));
    },
    [month]
  );

  const nights = checkIn && checkOut ? bookingNights(checkIn, checkOut) : 0;
  const rate = farmQuery.data?.pricePerNight ?? 0;

  // A local prediction only — the hold returns the authoritative quote.
  const predicted = useMemo(
    () => (nights > 0 ? predictQuote(rate, nights, guests) : null),
    [nights, rate, guests]
  );

  const canHold = !!(farmQuery.data?.id && checkIn && checkOut && nights > 0);

  const onHold = async () => {
    if (!farmQuery.data?.id || !checkIn || !checkOut) return;
    setHolding(true);
    try {
      const result = await bookingService.hold({
        farm_id: farmQuery.data.id,
        stay_start_date: checkIn,
        stay_end_date: checkOut,
        total_guests: guests,
      });
      router.push({
        pathname: "/checkout/[bookingId]",
        params: {
          bookingId: String(result.booking?.id ?? ""),
          bookingCode: String(result.booking?.booking_code ?? ""),
          farmSlug: String(slug ?? ""),
          checkIn,
          checkOut,
          guests: String(guests),
          holdExpiresAt: result.hold_expires_at,
        },
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error("Those seats were just taken. Please pick different dates.");
        void calendarQuery.refetch();
        setCheckOut(null);
      } else {
        toast.error(err instanceof ApiError ? err.message : "Could not hold those seats.");
      }
    } finally {
      setHolding(false);
    }
  };

  if (farmQuery.isLoading) {
    return (
      <Screen title="Choose your dates">
        <Skeleton height={280} />
      </Screen>
    );
  }

  if (!farmQuery.data) {
    return (
      <Screen title="Choose your dates">
        <EmptyState
          title="Could not load this farmstay"
          message={farmQuery.error instanceof ApiError ? farmQuery.error.message : "Please try again."}
          actionLabel="Try again"
          onAction={() => void farmQuery.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title="Choose your dates"
      subtitle={`${farmQuery.data.name} · ${formatINR(rate)} per night`}
    >
      {calendarQuery.isLoading ? (
        <Skeleton height={300} />
      ) : calendarQuery.error ? (
        <Card>
          <Text style={[styles.body, typography.body]}>
            We could not load the calendar for this month.{" "}
            {calendarQuery.error instanceof ApiError
              ? calendarQuery.error.message
              : "Please try again."}
          </Text>
          <Button
            label="Try again"
            variant="secondary"
            onPress={() => void calendarQuery.refetch()}
            style={styles.retry}
          />
        </Card>
      ) : (
        <MonthCalendar
          month={month}
          days={calendarQuery.data?.days ?? []}
          checkIn={checkIn}
          checkOut={checkOut}
          onSelectDay={onSelectDay}
          onPrevMonth={() => shiftMonth(-1)}
          onNextMonth={() => shiftMonth(1)}
          testID="month-calendar"
        />
      )}

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>Your stay</Text>
        <View style={styles.row}>
          <Text style={[styles.rowLabel, typography.body]}>Check-in</Text>
          <Text style={[styles.rowValue, typography.body]}>{checkIn ?? "Select a date"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.rowLabel, typography.body]}>Check-out</Text>
          <Text style={[styles.rowValue, typography.body]}>{checkOut ?? "Select a date"}</Text>
        </View>
        {nights > 0 ? (
          <View style={styles.row}>
            <Text style={[styles.rowLabel, typography.body]}>Nights</Text>
            <Text style={[styles.rowValue, typography.body]}>{nights}</Text>
          </View>
        ) : null}
      </Card>

      <GuestStepper
        value={guests}
        max={farmQuery.data.maxGuests}
        onChange={setGuests}
        hint={farmQuery.data.maxGuests < guests ? "Reduce the guest count to continue." : undefined}
        testID="guest-stepper"
      />

      {predicted ? (
        <View style={styles.estimate}>
          <Text style={[styles.estimateLabel, typography.caption]}>Estimated total</Text>
          <Text style={[styles.estimateValue, typography.heading]}>{formatINR(predicted.total)}</Text>
          <Text style={[styles.estimateNote, typography.caption]}>
            The final amount is calculated by the server and shown before you pay.
          </Text>
        </View>
      ) : null}

      <Button
        label={holding ? "Holding seats…" : "Hold these seats for 15 minutes"}
        onPress={onHold}
        disabled={!canHold}
        loading={holding}
        fullWidth
        testID="hold-seats"
      />
      {!canHold ? (
        <Text style={[styles.hint, typography.caption]}>
          Pick a check-in and a check-out date to continue.
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: colors.ink[700] },
  retry: { marginTop: spacing.md, alignSelf: "flex-start" },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xs },
  rowLabel: { color: colors.ink[500] },
  rowValue: { color: colors.ink[900] },
  estimate: {
    backgroundColor: colors.brand[50],
    borderRadius: radius.md,
    padding: spacing.base,
    gap: 2,
  },
  estimateLabel: { color: colors.ink[500] },
  estimateValue: { color: colors.brand[800] },
  estimateNote: { color: colors.ink[500], marginTop: spacing.xs },
  hint: { color: colors.ink[500], textAlign: "center" },
});
