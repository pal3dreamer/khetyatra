import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { adminService } from "@/features/admin/service";
import { hostService, type EscrowRow } from "@/features/host/service";
import { warningService } from "@/features/alerts/service";
import { EscrowChip } from "./host";
import { Button, Card, Chip, EmptyState, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatINR, formatDate } from "@khetyatra/shared";

/**
 * The admin console (docs/mobile/03 §2.7, F8).
 *
 * Five sections over admin-only endpoints: the moderation queue, every
 * booking on the platform, the full escrow ledger (release/refund with a
 * confirm step — money never moves on a single tap), active warnings with
 * revoke, and system liveness (source health + background jobs).
 *
 * The client only ever *asks*: every write here is `requireAdmin` on the
 * server, so a tampered build still cannot moderate or refund.
 */
type Section = "moderation" | "bookings" | "escrow" | "warnings" | "system";

const BOOKING_FILTERS = ["Pending", "Confirmed", "Active", "Completed", "Cancelled"];

interface ConfirmState {
  kind: "release" | "refund" | "revoke";
  id: number;
  label: string;
}

export default function AdminConsoleScreen() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [section, setSection] = useState<Section>("moderation");
  const [reportStatus, setReportStatus] = useState<"pending_moderation" | "confirmed" | "rejected">(
    "pending_moderation"
  );
  const [bookingStatus, setBookingStatus] = useState<string | undefined>(undefined);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [acting, setActing] = useState(false);

  const reportsQuery = useQuery({
    queryKey: ["admin", "reports", reportStatus],
    queryFn: () => adminService.reports(reportStatus, { limit: 50 }),
    enabled: section === "moderation",
  });

  const bookingsQuery = useQuery({
    queryKey: ["admin", "bookings", bookingStatus ?? "all"],
    queryFn: () => adminService.allBookings({ status: bookingStatus, limit: 50 }),
    enabled: section === "bookings",
  });

  const escrowQuery = useQuery({
    queryKey: ["admin", "escrow"],
    queryFn: () => adminService.escrow(),
    enabled: section === "escrow",
  });

  const warningsQuery = useQuery({
    queryKey: ["warnings", { status: "Active" }],
    queryFn: () => warningService.list({ status: "Active", limit: 50 }),
    enabled: section === "warnings",
  });

  const jobsQuery = useQuery({
    queryKey: ["admin", "jobs"],
    queryFn: () => adminService.jobsStatus(),
    enabled: section === "system",
    refetchInterval: 30_000,
  });

  const healthQuery = useQuery({
    queryKey: ["safety", "sources-health"],
    queryFn: () => warningService.sourceHealth(),
    enabled: section === "system",
    refetchInterval: 60_000,
  });

  const runConfirm = async () => {
    if (!confirm) return;
    setActing(true);
    try {
      if (confirm.kind === "release") {
        await adminService.release(confirm.id, "Released from the mobile admin console.");
        toast.success("Escrow released to the host.");
      } else if (confirm.kind === "refund") {
        await adminService.refund(confirm.id, "Emergency refund from the mobile admin console.");
        toast.success("Guest refunded in full.");
      } else {
        await hostService.revokeWarning(String(confirm.id));
        toast.success("Warning revoked.");
      }
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["escrow"] });
      await queryClient.invalidateQueries({ queryKey: ["warnings"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setActing(false);
    }
  };

  return (
    <Screen title="Admin console" scroll={false}>
      <View style={styles.sectionRow}>
        <Chip label="Moderate" selected={section === "moderation"} onPress={() => setSection("moderation")} tone="brand" />
        <Chip label="Bookings" selected={section === "bookings"} onPress={() => setSection("bookings")} tone="brand" />
        <Chip label="Escrow" selected={section === "escrow"} onPress={() => setSection("escrow")} tone="brand" />
        <Chip label="Warnings" selected={section === "warnings"} onPress={() => setSection("warnings")} tone="brand" />
        <Chip label="System" selected={section === "system"} onPress={() => setSection("system")} tone="brand" />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {section === "moderation" ? (
          <>
            <View style={styles.chips}>
              <Chip
                label="Pending"
                selected={reportStatus === "pending_moderation"}
                onPress={() => setReportStatus("pending_moderation")}
              />
              <Chip
                label="Confirmed"
                selected={reportStatus === "confirmed"}
                onPress={() => setReportStatus("confirmed")}
              />
              <Chip
                label="Rejected"
                selected={reportStatus === "rejected"}
                onPress={() => setReportStatus("rejected")}
              />
            </View>
            {reportsQuery.isLoading ? (
              <SkeletonCard lines={4} />
            ) : (reportsQuery.data ?? []).length === 0 ? (
              <EmptyState title="Queue is clear" message={`No ${reportStatus.replace("_", " ")} reports.`} />
            ) : (
              (reportsQuery.data ?? []).map((report) => (
                <Card key={report.id}>
                  <View style={styles.rowBetween}>
                    <ScoreBand band={report.score_band} score={report.credibility_score} />
                    <Text style={styles.muted}>
                      {report.reported_at ? formatDate(report.reported_at) : ""}
                    </Text>
                  </View>
                  <Text style={[styles.rowTitle, typography.bodyStrong]} numberOfLines={1}>
                    {report.claimed_type} · {report.location_name ?? "Unknown location"}
                  </Text>
                  <Text style={styles.muted} numberOfLines={1}>
                    {report.users
                      ? `By ${report.users.first_name ?? ""} ${report.users.last_name ?? ""}`.trim()
                      : report.report_code ?? ""}
                  </Text>
                  <Button
                    label="Review"
                    variant="secondary"
                    onPress={() => router.push(`/admin/reports/${report.id}`)}
                    style={styles.rowAction}
                    testID={`review-${report.id}`}
                  />
                </Card>
              ))
            )}
          </>
        ) : null}

        {section === "bookings" ? (
          <>
            <View style={styles.chips}>
              <Chip label="All" selected={!bookingStatus} onPress={() => setBookingStatus(undefined)} />
              {BOOKING_FILTERS.map((status) => (
                <Chip
                  key={status}
                  label={status}
                  selected={bookingStatus === status}
                  onPress={() => setBookingStatus(status)}
                />
              ))}
            </View>
            {bookingsQuery.isLoading ? (
              <SkeletonCard lines={4} />
            ) : (bookingsQuery.data ?? []).length === 0 ? (
              <EmptyState title="No bookings" message="Nothing matches this filter." />
            ) : (
              (bookingsQuery.data ?? []).map((booking) => (
                <Card key={booking.id}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.rowTitle, typography.bodyStrong]} numberOfLines={1}>
                      {booking.farmName}
                    </Text>
                    <Chip label={booking.status} tone="brand" />
                  </View>
                  <Text style={styles.muted}>
                    {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)} ·{" "}
                    {formatINR(booking.total)}
                  </Text>
                  <Text style={styles.muted}>
                    {booking.guestName ?? "Guest"}
                    {booking.guestEmail ? ` · ${booking.guestEmail}` : ""}
                  </Text>
                </Card>
              ))
            )}
          </>
        ) : null}

        {section === "escrow" ? (
          escrowQuery.isLoading ? (
            <SkeletonCard lines={4} />
          ) : (escrowQuery.data ?? []).length === 0 ? (
            <EmptyState title="Ledger is empty" message="No payments have reached escrow yet." />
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
                  {row.bookings?.farms?.title ?? "Stay"} · {row.payment_code ?? `#${row.id}`}
                </Text>
                <Text style={styles.muted}>
                  {row.bookings?.users
                    ? `${row.bookings.users.first_name ?? ""} ${row.bookings.users.last_name ?? ""}`.trim()
                    : ""}
                </Text>
                {row.escrow_status === "Held_In_Escrow" ? (
                  <View style={styles.actions}>
                    <Button
                      label="Release to host"
                      variant="secondary"
                      onPress={() =>
                        setConfirm({ kind: "release", id: row.id, label: `Release ${formatINR(Number(row.total_charged ?? 0))} to the host?` })
                      }
                      style={styles.actionButton}
                      testID={`release-${row.id}`}
                    />
                    <Button
                      label="Emergency refund"
                      variant="danger"
                      onPress={() =>
                        setConfirm({ kind: "refund", id: row.id, label: `Refund ${formatINR(Number(row.total_charged ?? 0))} to the guest in full?` })
                      }
                      style={styles.actionButton}
                      testID={`refund-${row.id}`}
                    />
                  </View>
                ) : null}
              </Card>
            ))
          )
        ) : null}

        {section === "warnings" ? (
          <>
            <Button
              label="Broadcast a warning"
              variant="secondary"
              fullWidth
              onPress={() => router.push("/host/warnings/new")}
              testID="admin-broadcast"
            />
            {warningsQuery.isLoading ? (
              <SkeletonCard lines={3} />
            ) : (warningsQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No active warnings" message="Broadcasts and confirmed reports appear here." />
            ) : (
              (warningsQuery.data?.items ?? []).map((warning) => (
                <Card key={warning.id}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.rowTitle, typography.bodyStrong]} numberOfLines={1}>
                      {warning.title}
                    </Text>
                    <Chip label={warning.severity} tone={warning.severity === "Critical" || warning.severity === "High" ? "danger" : "warning"} />
                  </View>
                  <Text style={styles.muted}>
                    {warning.impactRadiusKm} km · {warning.farmName ?? "area-wide"} · until{" "}
                    {formatDate(warning.expiresAt)}
                  </Text>
                  <Button
                    label="Revoke"
                    variant="danger"
                    onPress={() =>
                      setConfirm({ kind: "revoke", id: Number(warning.id), label: `Revoke “${warning.title}”?` })
                    }
                    style={styles.rowAction}
                    testID={`revoke-${warning.id}`}
                  />
                </Card>
              ))
            )}
          </>
        ) : null}

        {section === "system" ? (
          <>
            <Card>
              <Text style={[styles.rowTitle, typography.heading]}>Background jobs</Text>
              <Text style={styles.muted}>
                {jobsQuery.data?.running ? "Scheduler running" : "Scheduler not running"}
                {jobsQuery.data?.jobs
                  ? ` · ${Object.keys(jobsQuery.data.jobs).length} jobs`
                  : ""}
              </Text>
              {jobsQuery.data
                ? Object.entries(jobsQuery.data.jobs).map(([name, job]) => (
                    <View key={name} style={styles.jobRow}>
                      <Text style={[typography.body, styles.jobName]} numberOfLines={1}>
                        {name}
                      </Text>
                      <Text
                        style={[
                          styles.muted,
                          { textAlign: "right", marginTop: 0 },
                          job.last_error ? styles.errorText : undefined,
                        ]}
                      >
                        {job.last_error
                          ? job.last_error.slice(0, 40)
                          : job.last_ok_at
                            ? `ok ${formatDate(job.last_ok_at)}`
                            : "never run"}
                      </Text>
                    </View>
                  ))
                : null}
            </Card>

            <Card>
              <Text style={[styles.rowTitle, typography.heading]}>Source health</Text>
              {healthQuery.isLoading ? (
                <Text style={styles.muted}>Checking sources…</Text>
              ) : healthQuery.isError ? (
                <Text style={styles.errorText}>Could not load source health.</Text>
              ) : (
                Object.entries((healthQuery.data as Record<string, any>) ?? {}).map(([name, value]) => (
                  <View key={name} style={styles.jobRow}>
                    <Text style={[typography.body, styles.jobName]} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={styles.muted}>
                      {typeof value === "object"
                        ? String((value as any).status ?? (value as any).state ?? "ok")
                        : String(value)}
                    </Text>
                  </View>
                ))
              )}
            </Card>
          </>
        ) : null}
      </ScrollView>

      <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={[styles.sheetTitle, typography.heading]}>Confirm</Text>
            <Text style={[styles.body, typography.body]}>{confirm?.label}</Text>
            <View style={styles.sheetActions}>
              <Button label="Cancel" variant="ghost" onPress={() => setConfirm(null)} style={styles.sheetButton} />
              <Button
                label={confirm?.kind === "revoke" ? "Revoke" : confirm?.kind === "refund" ? "Refund" : "Release"}
                variant={confirm?.kind === "refund" ? "danger" : "primary"}
                onPress={runConfirm}
                loading={acting}
                style={styles.sheetButton}
                testID="confirm-action"
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function ScoreBand({ band, score }: { band?: string; score?: number }) {
  const tone = band === "high" ? "brand" : band === "medium" ? "warning" : "neutral";
  return (
    <View style={styles.bandRow}>
      <Chip label={`${score ?? 0}/100`} tone={tone as any} />
      <Text style={styles.muted}>{band ?? "unknown"} credibility</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
  },
  list: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  rowTitle: { color: colors.ink[900], flex: 1 },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2 },
  errorText: { color: colors.danger },
  bandRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowAction: { alignSelf: "flex-start", marginTop: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  actionButton: { flex: 1 },
  jobRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: spacing.xs,
    alignItems: "center",
  },
  jobName: { color: colors.ink[700], flex: 1 },
  body: { color: colors.ink[700] },
  backdrop: { flex: 1, backgroundColor: "rgba(16,24,40,0.5)", justifyContent: "center", padding: spacing.base },
  sheet: { backgroundColor: colors.ink.white, borderRadius: radius.xl, padding: spacing.base, gap: spacing.sm },
  sheetTitle: { color: colors.ink[900] },
  sheetActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: spacing.sm },
  sheetButton: { paddingHorizontal: spacing.lg },
});
