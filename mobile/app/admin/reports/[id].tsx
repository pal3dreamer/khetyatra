import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import "@/core/i18n";
import { adminService, type ReportSignal } from "@/features/admin/service";
import { Button, Card, Chip, EmptyState, Field, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, radius, spacing, typography } from "@/core/theme";
import { formatDate } from "@khetyatra/shared";
import { humanError } from "@/core/errors";
import { ApiError } from "@/core/api";

/**
 * Moderation detail (docs/mobile/03 F8).
 *
 * The moderator sees everything the score was built from — the photo, every
 * weighted signal with its points, and the GPS-vs-EXIF delta — then commits
 * one of three audited decisions. `request_info` returns the report to the
 * queue; `confirm` makes the engine broadcast a warning.
 */
type Decision = "confirm" | "reject" | "request_info";

const DECISIONS: { key: Decision; labelKey: string; variant: "primary" | "danger" | "secondary" }[] = [
  { key: "confirm", labelKey: "admin.decisionConfirm", variant: "primary" },
  { key: "request_info", labelKey: "admin.decisionRequestInfo", variant: "secondary" },
  { key: "reject", labelKey: "admin.decisionReject", variant: "danger" },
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
  const { t } = useTranslation();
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

  const statusLabel = (status: string) =>
    t(`admin.reportStatus.${status}`, { defaultValue: status.replace("_", " ") });

  const onSubmit = async () => {
    if (!decision) return;
    setSubmitting(true);
    try {
      await adminService.decide(String(id), decision, reason.trim() || "Moderation review completed.");
      toast.success(
        decision === "confirm"
          ? t("admin.decisionConfirmedToast")
          : decision === "reject"
            ? t("admin.decisionRejectedToast")
            : t("admin.decisionRequestedToast")
      );
      router.back();
    } catch (err) {
      toast.error(humanError(err, t, "admin.decisionFailedToast"));
    } finally {
      setSubmitting(false);
    }
  };

  if (detailQuery.isLoading) {
    return (
      <Screen title={t("admin.reportTitle")} scroll={false}>
        <SkeletonCard lines={6} />
      </Screen>
    );
  }

  if (detailQuery.isError || !report) {
    return (
      <Screen title={t("admin.reportTitle")} scroll={false}>
        <EmptyState
          title={t("admin.loadReportFailed")}
          message={detailQuery.error instanceof ApiError ? humanError(detailQuery.error, t) : undefined}
          actionLabel={t("admin.goBack")}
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
    <Screen title={report.report_code ?? t("admin.reportFallbackTitle", { id: report.id })} scroll={false}>
      <ScrollView contentContainerStyle={styles.content}>
        {report.photo_url ? (
          <Image source={{ uri: report.photo_url }} style={styles.photo} resizeMode="cover" />
        ) : null}

        <Card>
          <View style={styles.rowBetween}>
            <Chip
              label={t("admin.scoreChip", {
                score: report.credibility_score,
                band: t(`admin.scoreBand.${report.score_band}`, { defaultValue: report.score_band }),
              })}
              tone="brand"
            />
            <Chip label={statusLabel(report.status)} />
          </View>
          <Text style={[styles.title, typography.heading]}>{report.claimed_type}</Text>
          <Text style={styles.muted}>
            {report.location_name ?? t("admin.unknownLocation")}
          </Text>
          {report.reported_at ? <Text style={styles.muted}>{formatDate(report.reported_at)}</Text> : null}
          {report.details ? <Text style={[styles.body, typography.body]}>{report.details}</Text> : null}
          <Text style={styles.muted}>
            {report.users
              ? t("admin.reporter", {
                  name: `${report.users.first_name ?? ""} ${report.users.last_name ?? ""}`,
                }).trim() + (report.users.email ? t("admin.reporterEmail", { email: report.users.email }) : "")
              : t("admin.reporterUnknown")}
          </Text>
        </Card>

        <Card>
          <Text style={[styles.title, typography.heading]}>{t("admin.gpsVsExif")}</Text>
          <Text style={styles.muted}>
            {t("admin.deviceLine", {
              value: hasGps
                ? `${Number(report.device_lat).toFixed(5)}, ${Number(report.device_lng).toFixed(5)}`
                : t("admin.noFix"),
            })}
          </Text>
          <Text style={styles.muted}>
            {t("admin.exifLine", {
              value: hasExif
                ? `${Number(report.photo_exif_lat).toFixed(5)}, ${Number(report.photo_exif_lng).toFixed(5)}`
                : t("admin.noGpsInPhoto"),
            })}
          </Text>
          {report.photo_exif_time ? (
            <Text style={styles.muted}>
              {t("admin.photoTaken", { date: formatDate(report.photo_exif_time) })}
            </Text>
          ) : null}
          <Text style={[styles.delta, typography.bodyStrong]}>
            {deltaKm != null
              ? deltaKm > 5
                ? t("admin.deltaMismatch", { km: deltaKm.toFixed(2) })
                : t("admin.deltaMatch", { km: deltaKm.toFixed(2) })
              : t("admin.deltaUnavailable")}
          </Text>
        </Card>

        <Card>
          <Text style={[styles.title, typography.heading]}>{t("admin.signalBreakdown")}</Text>
          {(report.report_signals ?? []).length === 0 ? (
            <Text style={styles.muted}>{t("admin.noSignals")}</Text>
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
                  {t("admin.signalWeight", {
                    value: signal.signal_value,
                    weight: Number(signal.weight).toFixed(2),
                  })}
                </Text>
                {signal.description ? <Text style={styles.muted}>{signal.description}</Text> : null}
              </View>
            ))
          )}
        </Card>

        {report.status === "pending_moderation" ? (
          <Card>
            <Text style={[styles.title, typography.heading]}>{t("admin.yourDecision")}</Text>
            <Field
              label={t("admin.reasonLabel")}
              value={reason}
              onChangeText={setReason}
              placeholder={t("admin.reasonPlaceholder")}
              multiline
              testID="decision-reason"
            />
            {DECISIONS.map((option) => (
              <Button
                key={option.key}
                label={t(option.labelKey)}
                variant={decision === option.key ? option.variant : "secondary"}
                onPress={() => setDecision(option.key)}
                style={styles.decisionButton}
                testID={`decision-${option.key}`}
              />
            ))}
            <Button
              label={t("admin.submitDecision")}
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
            <Text style={[styles.title, typography.heading]}>{t("admin.alreadyDecided")}</Text>
            <Text style={styles.muted}>
              {t("admin.statusLine", { status: statusLabel(report.status) })}
              {report.moderator_note ? t("admin.moderatorNote", { note: report.moderator_note }) : ""}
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
