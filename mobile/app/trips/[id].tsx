import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";

import { bookingService } from "@/features/booking/service";
import { farmService } from "@/features/farms/service";
import { MonthCalendar } from "@/features/booking/components/MonthCalendar";
import { Button, Card, Chip, EmptyState, Screen, Skeleton } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatDate, formatINR, normalizeBooking, todayISO } from "@khetyatra/shared";

/**
 * Booking detail — status, escrow badge and the weather-aware reschedule.
 *
 * The reschedule is free when an official Orange/Red alert covers the stay;
 * the server decides eligibility, the app only shows the affordance.
 */
export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const bookingQuery = useQuery({
    queryKey: ["booking", id],
    queryFn: async () => {
      const list = await bookingService.list();
      const raw = list.find((b: any) => String(b.id) === String(id) || String(b.booking_code) === String(id));
      return raw ? normalizeBooking(raw) : null;
    },
    enabled: !!id,
  });

  const booking = bookingQuery.data;

  if (bookingQuery.isLoading) {
    return (
      <Screen title="Your trip">
        <Skeleton height={180} />
      </Screen>
    );
  }

  if (!booking) {
    return (
      <Screen title="Your trip">
        <EmptyState
          title="We could not find that booking"
          message="It may have been cancelled, or it belongs to another account."
          actionLabel="Back to my trips"
          onAction={() => router.replace("/trips")}
        />
      </Screen>
    );
  }

  const escrowLabel: Record<string, string> = {
    Held_In_Escrow: "Held in escrow",
    Released_To_Host: "Released to host",
    Refunded_To_Guest: "Refunded",
  };

  return (
    <Screen title={booking.farmName} subtitle={booking.location}>
      <Card>
        <View style={styles.headerRow}>
          <View style={styles.statusGroup}>
            <Chip label={booking.status} tone="brand" />
            {booking.escrowStatus ? (
              <Chip label={escrowLabel[booking.escrowStatus] ?? booking.escrowStatus} />
            ) : null}
          </View>
        </View>

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>Check-in</Text>
          <Text style={[styles.detailValue, typography.body]}>{formatDate(booking.checkIn)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>Check-out</Text>
          <Text style={[styles.detailValue, typography.body]}>{formatDate(booking.checkOut)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>Guests</Text>
          <Text style={[styles.detailValue, typography.body]}>{booking.guests}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>Total paid</Text>
          <Text style={[styles.totalValue, typography.heading]}>{formatINR(booking.total)}</Text>
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>Weather-aware changes</Text>
        <Text style={[styles.body, typography.body]}>
          If an official Orange or Red alert covers your stay, you can move your dates free of
          charge — no penalty, full refund if you cancel.
        </Text>
        <Button
          label="Change dates"
          variant="secondary"
          onPress={() => setRescheduleOpen(true)}
          style={styles.action}
          testID="open-reschedule"
        />
      </Card>

      <RescheduleModal
        visible={rescheduleOpen}
        bookingId={booking.id}
        farmSlug={booking.farmSlug}
        currentCheckIn={booking.checkIn}
        currentCheckOut={booking.checkOut}
        onClose={() => setRescheduleOpen(false)}
        onDone={() => {
          setRescheduleOpen(false);
          void bookingQuery.refetch();
          toast.success("Your dates were changed with no fees.");
        }}
      />
    </Screen>
  );
}

function RescheduleModal({
  visible,
  bookingId,
  farmSlug,
  currentCheckIn,
  currentCheckOut,
  onClose,
  onDone,
}: {
  visible: boolean;
  bookingId: string;
  farmSlug: string;
  currentCheckIn: string;
  currentCheckOut: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [month, setMonth] = useState(() => (currentCheckIn || todayISO()).slice(0, 7));
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const calendarQuery = useQuery({
    queryKey: ["farm", farmSlug, "availability", month],
    queryFn: () => farmService.availabilityMonth(farmSlug, month),
    enabled: visible && !!farmSlug,
  });

  const shiftMonth = (delta: number) => {
    const base = new Date(`${month}-01T00:00:00Z`);
    base.setUTCMonth(base.getUTCMonth() + delta);
    setMonth(base.toISOString().slice(0, 7));
  };

  const onSelect = (date: string) => {
    if (!start || (start && end)) {
      setStart(date);
      setEnd(null);
      return;
    }
    if (date <= start) {
      setStart(date);
      setEnd(null);
      return;
    }
    setEnd(date);
  };

  const onSave = async () => {
    if (!start || !end) return;
    setSaving(true);
    try {
      await bookingService.reschedule(bookingId, start, end, "Weather-aware change");
      onDone();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "We could not move your dates. Please try different ones."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <Text style={[styles.modalTitle, typography.heading]}>Choose new dates</Text>
            <Text style={[styles.body, typography.caption]}>
              Currently {formatDate(currentCheckIn)} → {formatDate(currentCheckOut)}.
            </Text>

            {calendarQuery.isLoading ? (
              <Skeleton height={280} />
            ) : (
              <MonthCalendar
                month={month}
                days={calendarQuery.data?.days ?? []}
                checkIn={start}
                checkOut={end}
                onSelectDay={onSelect}
                onPrevMonth={() => shiftMonth(-1)}
                onNextMonth={() => shiftMonth(1)}
              />
            )}

            <View style={styles.modalActions}>
              <Button label="Cancel" variant="ghost" onPress={onClose} style={styles.flex} />
              <Button
                label="Move my dates"
                onPress={onSave}
                disabled={!start || !end}
                loading={saving}
                style={styles.flex}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.sm },
  statusGroup: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  detailLabel: { color: colors.ink[500] },
  detailValue: { color: colors.ink[900] },
  totalValue: { color: colors.brand[800] },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700] },
  action: { marginTop: spacing.md, alignSelf: "flex-start" },
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: colors.ink[50],
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: "88%",
  },
  modalContent: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  modalTitle: { color: colors.ink[900] },
  modalActions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
