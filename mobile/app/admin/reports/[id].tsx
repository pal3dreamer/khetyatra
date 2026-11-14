import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";

import { adminService, type ReportSignal } from "@/features/admin/service";
import { Button, Card, Chip, EmptyState, Field, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatDate } from "@khetyatra/shared";

/**
 * Moderation detail (docs/mobile/03 F8).
 *
 * The moderator sees everything the score was built from — the photo, every
 * weighted signal with its points, and the GPS-vs-EXIF delta — then commits
 * one of three audited decisions. `request_info` returns the report to the
 * queue; `confirm` makes the engine broadcast a warning.
 */
type Decision = "confirm" | "reject" | "request_info";

const DECISIONS: { key: Decision; label: string; variant: "primary" | "danger" | "secondary" }[] = [
  { key: "confirm", label: "Confirm — broadcast", variant: "primary" },
  { key: "request_info", label: "Request info", variant: "secondary" },
  { key: "reject", label: "Reject", variant: "danger" },
];

/** Great-circle distance in km (the "GPS delta" shown in the signal table). */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const [decision, setDecision] = useState<Decision | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["admin", "report", String(id)],
    queryFn: () => adminService.reportDetail(String(id)),
  });

  const report = detailQuery.data;

  const onSubmit = async () => {
    if (!decision) return;
    setSubmitting(true);
    try {
      await adminService.decide(String(id), decision, reason.trim() || "Moderation review completed.");
      toast.success(
        decision === "confirm"
          ? "Confirmed — a warning was broadcast."
          : decision === "reject"
            ? "Report rejected."
            : "More info requested — back in the queue."
      );
      router.back();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not record the decision.");
    } finally {
      setSubmitting(false);
    }
  };

  if (detailQuery.isLoading) {
    return (
      <Screen title="Report" scroll={false}>
        <SkeletonCard lines={6} />
      </Screen>
    );
  }

  if (detailQuery.isError || !report) {
    return (
      <Screen title="Report" scroll={false}>
        <EmptyState
          title="Could not load this report"
          message={detailQuery.error instanceof ApiError ? detailQuery.error.message : undefined}
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const hasGps =
    Number.isFinite(Number(report.device_lat)) &&
    Number.isFinite(Number(report.device_lng)) &&
    Number(report.device_lat) !== 0;
  const hasExif =
    report.photo_exif_lat != null &&
    report.photo_exif_lng != null &&
    Number(report.photo_exif_lat) !== 0;
  const deltaKm =
    hasGps && hasExif
      ? haversineKm(
          { lat: Number(report.device_lat), lng: Number(report.device_lng) },
          { lat: Number(report.photo_exif_lat), lng: Number(report.photo_exif_lng) }
        )
      : null;

  return (
    <Screen title={report.report_code ?? `Report #${report.id}`} scroll={false}>
      <ScrollView contentContainerStyle={styles.content}>
        {report.photo_url ? (
          <Image source={{ uri: report.photo_url }} style={styles.photo} resizeMode="cover" />
        ) : null}

        <Card>
          <View style={styles.rowBetween}>
            <Chip label={`${report.credibility_score}/100 · ${report.score_band}`} tone="brand" />
            <Chip label={report.status.replace("_", " ")} />
          </View>
          <Text style={[styles.title, typography.heading]}>{report.claimed_type}</Text>
          <Text style={styles.muted}>{report.location_name ?? "Unknown location"}</Text>
          {report.reported_at ? <Text style={styles.muted}>{formatDate(report.reported_at)}</Text> : null}
          {report.details ? <Text style={[styles.body, typography.body]}>{report.details}</Text> : null}
          <Text style={styles.muted}>
            {report.users
              ? `Reporter: ${report.users.first_name ?? ""} ${report.users.last_name ?? ""}`.trim() +
                (report.users.email ? ` · ${report.users.email}` : "")
              : "Reporter unknown"}
          </Text>
        </Card>

        <Card>
          <Text style={[styles.title, typography.heading]}>GPS vs photo EXIF</Text>
          <Text style={styles.muted}>
            Device: {hasGps ? `${Number(report.device_lat).toFixed(5)}, ${Number(report.device_lng).toFixed(5)}` : "no fix"}
          </Text>
          <Text style={styles.muted}>
            EXIF:{" "}
            {hasExif
              ? `${Number(report.photo_exif_lat).toFixed(5)}, ${Number(report.photo_exif_lng).toFixed(5)}`
              : "no GPS in photo"}
          </Text>
          {report.photo_exif_time ? (
            <Text style={styles.muted}>Photo taken {formatDate(report.photo_exif_time)}</Text>
          ) : null}
          <Text style={[styles.delta, typography.bodyStrong]}>
            {deltaKm != null
              ? `Delta: ${deltaKm.toFixed(2)} km${deltaKm > 5 ? " — mismatch, weight against" : " — consistent"}`
              : "Delta unavailable — one side has no coordinates."}
          </Text>
        </Card>

        <Card>
          <Text style={[styles.title, typography.heading]}>Signal breakdown</Text>
          {(report.report_signals ?? []).length === 0 ? (
            <Text style={styles.muted}>No signals were stored for this report.</Text>
          ) : (
            (report.report_signals ?? []).map((signal: ReportSignal, index: number) => (
              <View key={signal.id ?? index} style={styles.signalRow}>
                <View style={styles.signalHead}>
                  <Text style={[typography.bodyStrong, styles.signalName]} numberOfLines={1}>
                    {signal.signal_name}
                  </Text>
                  <Text style={[typography.bodyStrong, styles.signalPoints]}>
                    {Number(signal.score_points) >= 0 ? "+" : ""}
                    {Number(signal.score_points).toFixed(1)}
                  </Text>
                </View>
                <Text style={styles.muted} numberOfLines={2}>
                  {signal.signal_value} · weight {Number(signal.weight).toFixed(2)}
                </Text>
                {signal.description ? <Text style={styles.muted}>{signal.description}</Text> : null}
              </View>
            ))
          )}
        </Card>

        {report.status === "pending_moderation" ? (
          <Card>
            <Text style={[styles.title, typography.heading]}>Your decision</Text>
            <Field
              label="Reason (recorded in the audit log)"
              value={reason}
              onChangeText={setReason}
              placeholder="What made you confirm or reject it?"
              multiline
              testID="decision-reason"
            />
            {DECISIONS.map((option) => (
              <Button
                key={option.key}
                label={option.label}
                variant={decision === option.key ? option.variant : "secondary"}
                onPress={() => setDecision(option.key)}
                style={styles.decisionButton}
                testID={`decision-${option.key}`}
              />
            ))}
            <Button
              label="Submit decision"
              variant="primary"
              onPress={onSubmit}
              disabled={!decision}
              loading={submitting}
              fullWidth
              testID="decision-submit"
            />
          </Card>
        ) : (
          <Card>
            <Text style={[styles.title, typography.heading]}>Already decided</Text>
            <Text style={styles.muted}>
              Status: {report.status.replace("_", " ")}
              {report.moderator_note ? ` — “${report.moderator_note}”` : ""}
            </Text>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  photo: { width: "100%", height: 220, borderRadius: radius.lg, backgroundColor: colors.ink[100] },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  title: { color: colors.ink[900], marginTop: spacing.xs },
  body: { color: colors.ink[700], marginTop: spacing.xs },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2 },
  delta: { color: colors.brand[800], marginTop: spacing.sm },
  signalRow: { marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ink[100], paddingTop: spacing.sm },
  signalHead: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
  signalName: { color: colors.ink[900], flex: 1 },
  signalPoints: { color: colors.brand[700] },
  decisionButton: { marginTop: spacing.sm },
});
