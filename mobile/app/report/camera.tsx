import React, { useCallback, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { CameraView, useCameraPermissions, type CameraType } from "expo-camera";
import * as Location from "expo-location";
import * as ImageManipulator from "expo-image-manipulator";

import { Button, Card, Chip, Field, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError, apiUpload, apiPost } from "@/core/api";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * The capture-only report camera (Path B).
 *
 * Capture-only by design: the gallery is never offered, so the capture time
 * and camera hardware stay verifiable. The GPS fix is attached at the moment
 * of capture — and when the fix is unavailable the photo is still usable
 * (F5.5): the report goes through with a "location missing" warning and the
 * server scores it lower rather than rejecting it. The image is compressed
 * to 1200px (web parity) and uploaded through the multipart endpoint (CS-F).
 */

const HAZARD_TYPES = [
  "Landslide / Rockfall",
  "Road/Path Damage",
  "Flood / Stream Overflow",
  "Landslip on Route",
  "Bridge Damage",
  "Other Hazard",
];

type GpsState = "idle" | "locating" | "locked" | "unavailable";

interface Capture {
  uri: string;
  /** null when the device could not get a fix — the report still submits. */
  latitude: number | null;
  longitude: number | null;
  capturedAt: string;
  exifLat?: number;
  exifLng?: number;
}

const GPS_LABEL: Record<GpsState, { text: string; tone: "brand" | "warning" | "neutral" }> = {
  idle: { text: "GPS: waiting", tone: "neutral" },
  locating: { text: "GPS: locating…", tone: "neutral" },
  locked: { text: "GPS locked", tone: "brand" },
  unavailable: { text: "GPS unavailable", tone: "warning" },
};

export default function ReportCameraScreen() {
  const router = useRouter();
  const toast = useToast();

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [gps, setGps] = useState<GpsState>("idle");
  const [capture, setCapture] = useState<Capture | null>(null);
  const [hazardType, setHazardType] = useState(HAZARD_TYPES[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const onCapture = useCallback(async () => {
    // The GPS fix must be taken at the moment of capture — but a missing fix
    // must not lose the photo (F5.5).
    setGps("locating");
    let fix: { latitude: number; longitude: number } | null = null;
    try {
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      fix = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setGps("locked");
    } catch {
      setGps("unavailable");
    }

    try {
      const photo = await takePhoto();
      if (!photo) {
        toast.error("Could not capture the photo. Please try again.");
        return;
      }

      // Compress to ≤1200px (web parity). The EXIF comes from the camera
      // itself (taken with `exif: true`) — re-encoding must not lose it.
      const compressed = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 1200 } }],
        { compress: 0.82 }
      );

      const exif = readExif(photo.exif);

      setCapture({
        uri: compressed.uri,
        latitude: fix?.latitude ?? null,
        longitude: fix?.longitude ?? null,
        capturedAt: new Date().toISOString(),
        exifLat: exif.latitude,
        exifLng: exif.longitude,
      });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not capture the photo. Please try again.");
    }
  }, [toast]);

  const onSubmit = useCallback(async () => {
    if (!capture) return;
    setBusy(true);
    try {
      // 1. Upload the photo (CS-F). The capture stays in memory, so a failed
      //    upload can simply be retried (F5.5).
      const form = new FormData();
      form.append("photo", {
        uri: capture.uri,
        name: `report-${Date.now()}.jpg`,
        type: "image/jpeg",
      } as any);

      const uploaded = await apiUpload<any>("/uploads/photos", form);
      const photoUrl = uploaded.data?.photo_url;
      if (!photoUrl) throw new Error("The photo could not be uploaded.");

      // 2. File the report with the GPS and EXIF metadata. Without a device
      //    fix the coords go up as null — the server accepts them and scores
      //    the missing location lower instead of rejecting the report.
      const result = await apiPost<any>("/reports", {
        photo_url: photoUrl,
        latitude: capture.latitude,
        longitude: capture.longitude,
        photo_exif_lat: capture.exifLat,
        photo_exif_lng: capture.exifLng,
        photo_exif_time: capture.capturedAt,
        location_name: capture.latitude == null ? "GPS unavailable at capture" : undefined,
        claimed_type: hazardType,
        details: details.trim() || undefined,
        is_live_camera: true,
      });

      const score = result.data?.score;
      const band = result.data?.scoreBand;

      router.replace({
        pathname: "/report/result",
        params: {
          score: String(score ?? 0),
          band: String(band ?? "medium"),
        },
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        toast.error("Only verified guests and hosts can file a hazard report.");
      } else {
        // The capture is kept — the user can press submit again.
        toast.error(err instanceof ApiError ? err.message : "Could not submit the report — press submit to retry.");
      }
    } finally {
      setBusy(false);
    }
  }, [capture, hazardType, details, router, toast]);

  if (!permission) {
    return (
      <Screen title="Report a hazard">
        <Text style={styles.body}>Checking camera permission…</Text>
      </Screen>
    );
  }

  if (!permission.granted) {
    return (
      <Screen title="Report a hazard">
        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>Camera access</Text>
          <Text style={styles.body}>
            The camera is capture-only and the photo never leaves your device unencrypted in
            transit. We need it to photograph the hazard itself.
          </Text>
          <Button
            label="Allow camera access"
            onPress={requestPermission}
            fullWidth
            style={styles.action}
          />
        </Card>
      </Screen>
    );
  }

  if (capture) {
    const missingLocation = capture.latitude == null;
    return (
      <Screen title="Review your photo" subtitle={hazardType}>
        <Image source={{ uri: capture.uri }} style={styles.preview} />
        <Card>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, typography.caption]}>GPS</Text>
            <Text style={[styles.metaValue, typography.caption]}>
              {missingLocation
                ? "Unavailable"
                : `${capture.latitude!.toFixed(5)}, ${capture.longitude!.toFixed(5)}`}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, typography.caption]}>Captured</Text>
            <Text style={[styles.metaValue, typography.caption]}>{capture.capturedAt}</Text>
          </View>
          {capture.exifLat != null ? (
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, typography.caption]}>EXIF GPS</Text>
              <Text style={[styles.metaValue, typography.caption]}>
                {capture.exifLat.toFixed(5)}, {capture.exifLng?.toFixed(5)}
              </Text>
            </View>
          ) : null}
        </Card>

        {missingLocation ? (
          <View style={styles.warning}>
            <Text style={[styles.warningText, typography.captionStrong]}>
              Location missing — the report will still be reviewed, but the credibility score
              will be lower without a GPS fix.
            </Text>
          </View>
        ) : null}

        <Text style={[styles.label, typography.captionStrong]}>Hazard type</Text>
        <View style={styles.chips}>
          {HAZARD_TYPES.map((type) => (
            <Chip
              key={type}
              label={type}
              selected={hazardType === type}
              onPress={() => setHazardType(type)}
              tone="brand"
            />
          ))}
        </View>

        <Field
          label="Anything else we should know? (optional)"
          value={details}
          onChangeText={setDetails}
          placeholder="e.g. the road is blocked beyond this point"
          multiline
          numberOfLines={4}
        />

        <Button
          label="Submit for review"
          onPress={onSubmit}
          loading={busy}
          fullWidth
          testID="submit-report"
        />
        <Button
          label="Retake"
          variant="ghost"
          onPress={() => setCapture(null)}
          fullWidth
        />
      </Screen>
    );
  }

  const gpsInfo = GPS_LABEL[gps];
  return (
    <Screen title="Report a hazard" subtitle="Capture-only — no gallery">
      <View style={styles.cameraWrap}>
        <CameraView
          style={styles.camera}
          facing={facing}
          ref={(ref) => {
            cameraRef.current = ref;
          }}
        />
        <View style={styles.gpsPill}>
          <Chip label={gpsInfo.text} tone={gpsInfo.tone as any} />
        </View>
      </View>
      <View style={styles.cameraControls}>
        <Button
          label="Flip"
          variant="secondary"
          onPress={() => setFacing(facing === "back" ? "front" : "back")}
        />
        <Button label="Capture" onPress={onCapture} testID="capture-photo" />
      </View>
    </Screen>
  );
}

/** The camera ref — kept module-level so the capture handler can reach it. */
const cameraRef: { current: CameraView | null } = { current: null };

const takePhoto = async (): Promise<{ uri: string; exif?: any } | null> => {
  const camera = cameraRef.current as any;
  if (!camera?.takePictureAsync) return null;
  return camera.takePictureAsync({
    quality: 0.9,
    // Keep the EXIF — the server reads it for the credibility signals.
    exif: true,
    skipProcessing: false,
  });
};

/**
 * Pull the GPS coordinates out of the camera's EXIF payload.
 * The keys differ between platforms, so every spelling is checked.
 */
const readExif = (exif: any): { latitude?: number; longitude?: number } => {
  if (!exif) return {};
  const latitude = exif.GPSLatitude ?? exif.gpsLatitude ?? exif.latitude;
  const longitude = exif.GPSLongitude ?? exif.gpsLongitude ?? exif.longitude;
  const latRef = exif.GPSLatitudeRef ?? exif.gpsLatitudeRef;
  const lonRef = exif.GPSLongitudeRef ?? exif.gpsLongitudeRef;
  return {
    latitude:
      typeof latitude === "number"
        ? Math.abs(latitude) * (String(latRef ?? "N").toUpperCase().startsWith("S") ? -1 : 1)
        : undefined,
    longitude:
      typeof longitude === "number"
        ? Math.abs(longitude) *
          (String(lonRef ?? "E").toUpperCase().startsWith("W") ? -1 : 1)
        : undefined,
  };
};

const styles = StyleSheet.create({
  body: { color: colors.ink[700] },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  action: { marginTop: spacing.md },
  cameraWrap: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.ink[900] },
  camera: { width: "100%", height: 380 },
  gpsPill: { position: "absolute", top: spacing.sm, left: spacing.sm },
  cameraControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  preview: { width: "100%", height: 320, borderRadius: radius.lg, backgroundColor: colors.ink[100] },
  metaRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xxs },
  metaLabel: { color: colors.ink[500] },
  metaValue: { color: colors.ink[900] },
  warning: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  warningText: { color: colors.warning },
  label: { color: colors.ink[700], marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.base },
});
