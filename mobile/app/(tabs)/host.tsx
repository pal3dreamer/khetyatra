import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { hostService, type EscrowRow } from "@/features/host/service";
import { Button, Card, Chip, EmptyState, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { useAuthStore } from "@/core/auth-store";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatDate, formatINR } from "@khetyatra/shared";

/**
 * The host console (docs/mobile/03 §2.6).
 *
 * Three tabs over server-scoped data: my farms (with inline seat-capacity
 * editing), bookings for my farms, and the escrow ledger I can actually be
 * paid from. Every write goes straight to the server — nothing is mutated
 * locally first, because capacity and money are not optimistic.
 */
type Section = "farms" | "bookings" | "escrow";

export default function HostDashboardScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [section, setSection] = useState<Section>("farms");

  const hostId = user?.id;

  const farmsQuery = useQuery({
    queryKey: ["farms", { host_id: hostId }],
    queryFn: () => hostService.myFarms(hostId as number),
    enabled: !!hostId,
  });

  const bookingsQuery = useQuery({
    queryKey: ["bookings", "host"],
    queryFn: () => hostService.bookings(),
    enabled: !!hostId && section === "bookings",
  });

  const escrowQuery = useQuery({
    queryKey: ["escrow", "host"],
    queryFn: () => hostService.escrow(),
    enabled: !!hostId && section === "escrow",
  });

  const farms = farmsQuery.data?.items ?? [];

  const kpis = useMemo(() => {
    const upcoming = (bookingsQuery.data ?? []).filter((b) =>
      ["Confirmed", "Active"].includes(b.status)
    ).length;
    const held = (escrowQuery.data ?? [])
      .filter((r) => r.escrow_status === "Held_In_Escrow")
      .reduce((sum, r) => sum + Number(r.total_charged ?? 0), 0);
    return { farmCount: farms.length, upcoming, held };
  }, [farms.length, bookingsQuery.data, escrowQuery.data]);

  return (
    <Screen
      title={t("host.consoleTitle")}
      subtitle={user ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email : undefined}
      scroll={false}
      headerRight={
        <Button
          label={t("host.newFarm")}
          variant="ghost"
          onPress={() => router.push("/host/farms/new")}
          testID="new-farm"
        />
      }
    >
      <View style={styles.kpiRow}>
        <Kpi label={t("host.farms")} value={String(kpis.farmCount)} />
        <Kpi label={t("host.upcoming")} value={String(kpis.upcoming)} />
        <Kpi label={t("host.inEscrow")} value={formatINR(kpis.held)} />
      </View>

      <View style={styles.sectionRow}>
        <Chip label={t("host.farms")} selected={section === "farms"} onPress={() => setSection("farms")} tone="brand" />
        <Chip label={t("common.bookings")} selected={section === "bookings"} onPress={() => setSection("bookings")} tone="brand" />
        <Chip label={t("common.escrow")} selected={section === "escrow"} onPress={() => setSection("escrow")} tone="brand" />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {section === "farms" ? (
          farmsQuery.isLoading ? (
            <SkeletonCard lines={3} />
          ) : farms.length === 0 ? (
            <EmptyState
              title={t("host.noFarmsTitle")}
              message={t("host.noFarmsMessage")}
              actionLabel={t("host.createFarm")}
              onAction={() => router.push("/host/farms/new")}
            />
          ) : (
            <>
              {farms.map((farm) => (
                <FarmRow key={farm.slug} farm={farm} />
              ))}
              <Button
                label={t("host.broadcastWarning")}
                variant="secondary"
                onPress={() => router.push("/host/warnings/new")}
                fullWidth
                testID="broadcast-warning"
              />
            </>
          )
        ) : null}

        {section === "bookings" ? (
          bookingsQuery.isLoading ? (
            <SkeletonCard lines={3} />
          ) : (bookingsQuery.data ?? []).length === 0 ? (
            <EmptyState title={t("host.noBookingsTitle")} message={t("host.noBookingsMessage")} />
          ) : (
            (bookingsQuery.data ?? []).map((booking) => (
              <Card key={booking.id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.rowTitle, typography.bodyStrong]}>{booking.farmName}</Text>
                  <Chip label={t(`common.status.${booking.status}`, { defaultValue: booking.status })} tone="brand" />
                </View>
                <Text style={styles.muted}>
                  {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)} ·{" "}
                  {t("host.guestCount", { count: booking.guests })} · {formatINR(booking.total)}
                </Text>
              </Card>
            ))
          )
        ) : null}

        {section === "escrow" ? (
          escrowQuery.isLoading ? (
            <SkeletonCard lines={3} />
          ) : (escrowQuery.data ?? []).length === 0 ? (
            <EmptyState
              title={t("host.noEscrowTitle")}
              message={t("host.noEscrowMessage")}
            />
          ) : (
            (escrowQuery.data ?? []).map((row: EscrowRow) => (
              <Card key={row.id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.rowTitle, typography.bodyStrong]}>
                    {formatINR(Number(row.total_charged ?? 0))}
                  </Text>
                  <EscrowChip status={row.escrow_status} />
                </View>
                <Text style={styles.muted}>
                  {row.bookings?.farms?.title ?? t("host.stay")} · {row.payment_code ?? `#${row.id}`}
                </Text>
                <Text style={styles.muted}>
                  {t("host.escrowBreakdown", {
                    stay: formatINR(Number(row.stay_amount ?? 0)),
                    fee: formatINR(Number(row.platform_fee ?? 0)),
                  })}
                </Text>
              </Card>
            ))
          )
        ) : null}

        <Button
          label={t("host.refresh")}
          variant="ghost"
          onPress={() => {
            void farmsQuery.refetch();
            void bookingsQuery.refetch();
            void escrowQuery.refetch();
            void queryClient.invalidateQueries({ queryKey: ["escrow"] });
          }}
          loading={farmsQuery.isRefetching || bookingsQuery.isRefetching || escrowQuery.isRefetching}
        />
      </ScrollView>
    </Screen>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kpi}>
      <Text style={[styles.kpiValue, typography.heading]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[styles.kpiLabel, typography.caption]}>{label}</Text>
    </View>
  );
}

export function EscrowChip({ status }: { status: string }) {
  const { t } = useTranslation();
  const tone =
    status === "Held_In_Escrow" ? "warning" : status === "Refunded_To_Guest" ? "neutral" : "brand";
  const label =
    status === "Held_In_Escrow"
      ? t("host.escrowStatus.held")
      : status === "Released_To_Host"
        ? t("host.escrowStatus.released")
        : status === "Refunded_To_Guest"
          ? t("host.escrowStatus.refunded")
          : status;
  return <Chip label={label} tone={tone as any} />;
}

/** A farm row with inline seat-capacity editing (± and Save). */
function FarmRow({ farm }: { farm: { slug: string; name: string; location?: string; pricePerNight?: number; maxGuests?: number } }) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<number>(Number(farm.maxGuests ?? 2));
  const [saving, setSaving] = useState(false);
  const dirty = draft !== Number(farm.maxGuests ?? 2);

  const onSave = async () => {
    setSaving(true);
    try {
      await hostService.updateCapacity(farm.slug, draft);
      await queryClient.invalidateQueries({ queryKey: ["farms"] });
      toast.success(t("host.capacitySaved", { n: draft }));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("host.capacitySaveFailed"));
      setDraft(Number(farm.maxGuests ?? 2));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <View style={styles.rowBetween}>
        <Text style={[styles.rowTitle, typography.bodyStrong]} numberOfLines={1}>
          {farm.name}
        </Text>
        <Text style={[styles.rate, typography.bodyStrong]}>
          {formatINR(Number(farm.pricePerNight ?? 0))}{t("host.perNightSlash")}
        </Text>
      </View>
      {farm.location ? <Text style={styles.muted}>{farm.location}</Text> : null}

      <View style={styles.capacityRow}>
        <Text style={[styles.muted, styles.capacityLabel]}>{t("host.seats")}</Text>
        <View style={styles.stepper}>
          <Button
            label="−"
            variant="secondary"
            onPress={() => setDraft((d) => Math.max(1, d - 1))}
            style={styles.stepButton}
            testID={`capacity-dec-${farm.slug}`}
          />
          <Text style={[styles.capacityValue, typography.bodyStrong]}>{draft}</Text>
          <Button
            label="+"
            variant="secondary"
            onPress={() => setDraft((d) => d + 1)}
            style={styles.stepButton}
            testID={`capacity-inc-${farm.slug}`}
          />
        </View>
        {dirty ? (
          <Button
            label={t("common.save")}
            onPress={onSave}
            loading={saving}
            style={styles.saveButton}
            testID={`capacity-save-${farm.slug}`}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.base },
  kpi: {
    flex: 1,
    backgroundColor: colors.ink.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[100],
    padding: spacing.md,
    alignItems: "center",
  },
  kpiValue: { color: colors.ink[900] },
  kpiLabel: { color: colors.ink[500], marginTop: 2 },
  sectionRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  list: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  rowTitle: { color: colors.ink[900], flex: 1 },
  rate: { color: colors.brand[800] },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2 },
  capacityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  capacityLabel: { marginTop: 0, flex: 1 },
  stepper: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  stepButton: { paddingHorizontal: spacing.md },
  capacityValue: { color: colors.ink[900], minWidth: 28, textAlign: "center" },
  saveButton: { paddingHorizontal: spacing.md },
});
