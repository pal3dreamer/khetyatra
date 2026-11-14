import React, { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { Button, Card, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, radius, spacing, typography } from "@/core/theme";
import { useAuthStore } from "@/core/auth-store";

/**
 * The report primer.
 *
 * Explains what the app does with the photo before it asks for the camera:
 * EXIF is used to verify the capture, the photo is never published raw, and
 * only verified guests and hosts may file.
 */
export default function ReportPrimerScreen() {
  const router = useRouter();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [asking, setAsking] = useState(false);

  const verified = !!user?.is_verified;

  const onStart = useCallback(async () => {
    if (!hydrated) return;
    if (!user) {
      toast.error("Sign in to file a hazard report.");
      router.push("/auth/login?redirect=/report");
      return;
    }
    if (!verified) {
      toast.error("Verify your email before filing a report.");
      return;
    }
    setAsking(true);
    router.push("/report/camera");
  }, [hydrated, user, verified, router, toast]);

  return (
    <Screen
      title="Report a hazard"
      subtitle="Ground conditions that other travellers should know about"
    >
      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>What happens to your photo</Text>
        <Text style={[styles.body, typography.body]}>
          The photo is checked against seven independent signals — EXIF GPS versus your device GPS,
          camera hardware, capture time, rainfall, duplicate detection and an AI classifier — before
          a human moderator sees it.
        </Text>
        <Text style={[styles.body, typography.body]}>
          It is never published raw. Only confirmed reports are shared, and the original file stays
          with the moderation desk.
        </Text>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>Who can file</Text>
        <Text style={[styles.body, typography.body]}>
          Verified guests and hosts only. We ask for your account so a report can be traced, and so
          we can tell you what happened to it.
        </Text>
        {hydrated && !verified ? (
          <View style={styles.notice}>
            <Text style={[styles.noticeText, typography.captionStrong]}>
              Your email is not verified yet — verify it before filing a report.
            </Text>
          </View>
        ) : null}
      </Card>

      <Button
        label="Open the camera"
        onPress={onStart}
        loading={asking}
        disabled={hydrated && !verified}
        fullWidth
        testID="open-camera"
      />
      <Text style={[styles.footnote, typography.caption]}>
        The camera is capture-only — the app will not read your photo library, so the capture time
        and camera hardware stay verifiable.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700], marginBottom: spacing.xs },
  notice: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  noticeText: { color: colors.warning },
  footnote: { color: colors.ink[500], textAlign: "center" },
});
