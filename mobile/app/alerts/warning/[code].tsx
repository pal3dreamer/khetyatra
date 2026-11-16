import React, { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { warningService } from "@/features/alerts/service";
import { Button, Card, Chip, EmptyState, Screen, Skeleton } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";

/** Severity/status words come back from the server — map them at the display site only. */
const levelKey = (level: string) => `alerts.level.${level.toLowerCase()}`;

/**
 * Warning detail.
 *
 * The route carries an id **or** a human code — push notifications carry the
 * id, web links carry the code (docs/mobile/01 §10.1 amendment 6). The list
 * endpoint is searched for both.
 */
export default function WarningDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [acking, setAcking] = useState(false);

  const warningQuery = useQuery({
    queryKey: ["warning", code],
    queryFn: async () => {
      const result = await warningService.list({ status: "all", limit: 100 });
      const match = result.items.find(
        (w) =>
          String(w.id) === String(code) ||
          w.id.toUpperCase() === String(code).toUpperCase()
      );
      if (!match) {
        // The code may live outside the first page — pull the raw list.
        const raw = await warningService.list({ status: "all", limit: 200 });
        const rawMatch = raw.items.find(
          (w) =>
            String(w.id) === String(code) ||
            w.id.toUpperCase() === String(code).toUpperCase()
        );
        return rawMatch ?? null;
      }
      return match;
    },
    enabled: !!code,
  });

  const warning = warningQuery.data;

  const onImSafe = useCallback(async () => {
    if (!warning) return;
    setAcking(true);
    try {
      await warningService.acknowledge(warning.id);
      toast.success(t("alerts.ackSuccess"));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("alerts.ackFailed"));
    } finally {
      setAcking(false);
    }
  }, [warning, toast, t]);

  if (warningQuery.isLoading) {
    return (
      <Screen title={t("alerts.warningTitle")}>
        <Skeleton height={160} />
      </Screen>
    );
  }

  if (!warning) {
    return (
      <Screen title={t("alerts.warningTitle")}>
        <EmptyState
          title={t("alerts.notFoundTitle")}
          message={t("alerts.notFoundMessage")}
          actionLabel={t("alerts.backToAlerts")}
          onAction={() => router.replace("/alerts")}
        />
      </Screen>
    );
  }

  return (
    <Screen title={warning.title} subtitle={warning.farmName ?? t("offline.areaWide")}>
      <View style={styles.headerRow}>
        <Chip
          label={t(levelKey(warning.severity), { defaultValue: warning.severity })}
          tone={warning.severity === "Critical" || warning.severity === "High" ? "danger" : "warning"}
        />
        <Chip
          label={t(`alerts.status.${warning.status.toLowerCase()}`, { defaultValue: warning.status })}
          tone="brand"
        />
      </View>

      <Card>
        <Text style={[styles.body, typography.body]}>{warning.description}</Text>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>{t("alerts.details")}</Text>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.epicentre")}</Text>
          <Text style={[styles.detailValue, typography.body]}>
            {warning.epicenterLat.toFixed(3)}, {warning.epicenterLng.toFixed(3)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.impactRadius")}</Text>
          <Text style={[styles.detailValue, typography.body]}>
            {t("alerts.km", { km: warning.impactRadiusKm })}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.issued")}</Text>
          <Text style={[styles.detailValue, typography.body]}>{warning.issuedAt}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.expires")}</Text>
          <Text style={[styles.detailValue, typography.body]}>{warning.expiresAt}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, typography.body]}>{t("alerts.affectedBookings")}</Text>
          <Text style={[styles.detailValue, typography.body]}>{warning.affectedBookingsCount}</Text>
        </View>
      </Card>

      <Button
        label={t("alerts.safe")}
        onPress={onImSafe}
        loading={acking}
        fullWidth
        testID="im-safe"
      />
      <Text style={[styles.footnote, typography.caption]}>
        {t("alerts.safeFootnote")}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  body: { color: colors.ink[700] },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xs },
  detailLabel: { color: colors.ink[500] },
  detailValue: { color: colors.ink[900] },
  footnote: { color: colors.ink[500], textAlign: "center" },
});
