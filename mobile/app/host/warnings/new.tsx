import React, { useMemo, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Slider from "@react-native-community/slider";
import * as Location from "expo-location";
import { useTranslation } from "react-i18next";

import { hostService } from "@/features/host/service";
import { Button, Card, Chip, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { useAuthStore } from "@/core/auth-store";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * Manual warning broadcast (F7).
 *
 * A host (or admin — `requireHost` admits both) sends a radius-limited
 * warning to every guest booked inside it. The radius slider is capped at
 * 35 km, the epicentre must be a real fix, and the confirmation step shows
 * the estimated reach before anything is dispatched.
 */
const SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
const DURATIONS = [6, 12, 24, 48, 72];
const MIN_RADIUS = 2;
const MAX_RADIUS = 35;

export default function NewWarningScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);

  const [farmId, setFarmId] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<(typeof SEVERITIES)[number]>("High");
  const [durationHours, setDurationHours] = useState(48);
  const [radiusKm, setRadiusKm] = useState(10);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [locating, setLocating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [dispatching, setDispatching] = useState(false);

  const farmsQuery = useQuery({
    queryKey: ["farms", { host_id: user?.id }],
    queryFn: () => hostService.myFarms(user?.id as number),
    enabled: !!user?.id,
  });

  const farms = useMemo(() => farmsQuery.data?.items ?? [], [farmsQuery.data]);
  const selectedFarm = useMemo(
    () => farms.find((f) => String((f as any).id) === String(farmId)),
    [farms, farmId]
  );

  const valid =
    title.trim().length >= 3 &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    lat.trim() !== "" &&
    lng.trim() !== "";

  const onUseMyLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        toast.error(t("host.epicentrePermission"));
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLat(position.coords.latitude.toFixed(6));
      setLng(position.coords.longitude.toFixed(6));
    } catch {
      toast.error(t("host.gpsManual"));
    } finally {
      setLocating(false);
    }
  };

  const onConfirm = async () => {
    setDispatching(true);
    try {
      const warning = await hostService.issueWarning({
        farm_id: farmId,
        title: title.trim(),
        description: description.trim() || undefined,
        severity,
        epicenter_lat: Number(lat),
        epicenter_lng: Number(lng),
        impact_radius_km: radiusKm,
        duration_hours: durationHours,
      });
      setConfirming(false);
      const code = (warning as any)?.warning_code ?? (warning as any)?.id;
      toast.success(t("host.warningBroadcastToast", { code: code ?? "" }).trim());
      router.replace(code ? `/alerts/warning/${code}` : "/host");
    } catch (err) {
      setConfirming(false);
      toast.error(err instanceof ApiError ? err.message : t("host.broadcastFailed"));
    } finally {
      setDispatching(false);
    }
  };

  const hazardLevelLabel = (level: string) => t(`alerts.level.${level.toLowerCase()}`);

  return (
    <Screen title={t("host.broadcastWarning")} subtitle={t("host.broadcastSubtitle")}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {farmsQuery.isLoading ? null : farms.length === 0 ? (
          <Card>
            <Text style={[styles.body, typography.body]}>{t("host.noFarmsNote")}</Text>
          </Card>
        ) : (
          <Card>
            <Text style={[styles.label, typography.captionStrong]}>{t("host.farmOptional")}</Text>
            <View style={styles.chips}>
              {farms.map((farm) => (
                <Chip
                  key={farm.slug}
                  label={farm.name}
                  selected={String((farm as any).id) === String(farmId)}
                  onPress={() =>
                    setFarmId(
                      String((farm as any).id) === String(farmId)
                        ? undefined
                        : Number((farm as any).id)
                    )
                  }
                  tone="brand"
                />
              ))}
            </View>
            {selectedFarm ? (
              <Text style={styles.muted}>
                {t("host.tiedTo", { name: selectedFarm.name })}
                {selectedFarm.location
                  ? t("host.tiedToLocation", { location: selectedFarm.location })
                  : ""}
              </Text>
            ) : (
              <Text style={styles.muted}>{t("host.areaWideNote")}</Text>
            )}
          </Card>
        )}

        <Card>
          <Field
            label={t("host.headline")}
            value={title}
            onChangeText={setTitle}
            placeholder={t("host.headlinePlaceholder")}
            error={title.length > 0 && title.trim().length < 3 ? t("host.min3Chars") : null}
            testID="warning-title"
          />
          <Field
            label={t("host.detailsOptional")}
            value={description}
            onChangeText={setDescription}
            placeholder={t("host.detailsPlaceholder")}
            multiline
            numberOfLines={4}
            testID="warning-description"
          />

          <Text style={[styles.label, typography.captionStrong]}>{t("host.severity")}</Text>
          <View style={styles.chips}>
            {SEVERITIES.map((level) => (
              <Chip
                key={level}
                label={hazardLevelLabel(level)}
                selected={severity === level}
                onPress={() => setSeverity(level)}
                tone={level === "Critical" || level === "High" ? "danger" : "warning"}
              />
            ))}
          </View>

          <Text style={[styles.label, typography.captionStrong]}>{t("host.duration")}</Text>
          <View style={styles.chips}>
            {DURATIONS.map((hours) => (
              <Chip
                key={hours}
                label={t("host.durationHours", { hours })}
                selected={durationHours === hours}
                onPress={() => setDurationHours(hours)}
                tone="brand"
              />
            ))}
          </View>
        </Card>

        <Card>
          <Text style={[styles.label, typography.captionStrong]}>{t("alerts.epicentre")}</Text>
          <View style={styles.coordRow}>
            <View style={styles.coordField}>
              <Field
                label={t("host.latitude")}
                value={lat}
                onChangeText={setLat}
                keyboardType="numeric"
                placeholder="30.5"
                testID="warning-lat"
              />
            </View>
            <View style={styles.coordField}>
              <Field
                label={t("host.longitude")}
                value={lng}
                onChangeText={setLng}
                keyboardType="numeric"
                placeholder="79.5"
                testID="warning-lng"
              />
            </View>
          </View>
          <Button
            label={t("host.useMyLocation")}
            variant="secondary"
            onPress={onUseMyLocation}
            loading={locating}
            fullWidth
            testID="warning-use-gps"
          />

          <Text style={[styles.label, typography.captionStrong]}>
            {t("host.radius", { km: radiusKm })}
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={MIN_RADIUS}
            maximumValue={MAX_RADIUS}
            step={1}
            value={radiusKm}
            onValueChange={setRadiusKm}
            minimumTrackTintColor={colors.brand[600]}
            maximumTrackTintColor={colors.ink[200]}
            thumbTintColor={colors.brand[700]}
            testID="warning-radius"
          />
          <View style={styles.sliderBounds}>
            <Text style={styles.muted}>{t("alerts.km", { km: MIN_RADIUS })}</Text>
            <Text style={styles.muted}>{t("alerts.km", { km: MAX_RADIUS })}</Text>
          </View>
          <Text style={styles.muted}>{t("host.radiusNote")}</Text>
        </Card>

        <Button
          label={t("host.reviewBroadcast")}
          onPress={() => setConfirming(true)}
          disabled={!valid}
          fullWidth
          testID="warning-review"
        />
        {!valid ? (
          <Text style={styles.hint}>{t("host.headlineRequired")}</Text>
        ) : null}
      </ScrollView>

      <Modal visible={confirming} transparent animationType="fade" onRequestClose={() => setConfirming(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={[styles.sheetTitle, typography.heading]}>
              {t("host.confirmTitle")}
            </Text>
            <Text style={[styles.body, typography.body]}>
              {title}
            </Text>
            <Text style={styles.muted}>
              {t("host.confirmMeta", {
                severity: hazardLevelLabel(severity),
                duration: durationHours,
                radius: radiusKm,
              })}
              {t("host.confirmTie", {
                name: selectedFarm ? selectedFarm.name : t("host.areaWide"),
              })}
            </Text>
            <Text style={styles.muted}>
              {t("host.epicentreCoords", {
                lat: Number(lat || 0).toFixed(4),
                lng: Number(lng || 0).toFixed(4),
              })}
            </Text>
            <View style={styles.sheetActions}>
              <Button
                label={t("common.cancel")}
                variant="ghost"
                onPress={() => setConfirming(false)}
                style={styles.sheetButton}
              />
              <Button
                label={t("host.broadcast")}
                onPress={onConfirm}
                loading={dispatching}
                style={styles.sheetButton}
                testID="warning-broadcast"
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  label: { color: colors.ink[700], marginBottom: spacing.xs, marginTop: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.xs },
  body: { color: colors.ink[700] },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2 },
  hint: { color: colors.ink[500], ...typography.caption, textAlign: "center" },
  coordRow: { flexDirection: "row", gap: spacing.sm },
  coordField: { flex: 1 },
  slider: { width: "100%", height: 36 },
  sliderBounds: { flexDirection: "row", justifyContent: "space-between" },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay ?? "rgba(16,24,40,0.5)",
    justifyContent: "center",
    padding: spacing.base,
  },
  sheet: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    gap: spacing.sm,
  },
  sheetTitle: { color: colors.ink[900] },
  sheetActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: spacing.sm },
  sheetButton: { paddingHorizontal: spacing.lg },
});
