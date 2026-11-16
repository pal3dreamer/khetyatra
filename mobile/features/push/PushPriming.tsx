import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button, Card } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";
import { useAuthStore } from "@/core/auth-store";
import {
  getPushPermissionState,
  registerDevice,
  requestPushPermission,
} from "@/features/push/push-client";

/**
 * Contextual push permission priming (F6.1).
 *
 * Shown where having push matters — the Alerts screen and after a first
 * booking — never at onboarding. Renders nothing once permission is granted
 * (or when the user is signed out), so it costs nothing on the happy path.
 */
export function PushPriming({ context }: { context: "alerts" | "booking" }) {
  const { t } = useTranslation();
  const toast = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [state, setState] = useState<{ visible: boolean; canAskAgain: boolean }>({
    visible: false,
    canAskAgain: true,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      setState({ visible: false, canAskAgain: true });
      return;
    }
    let cancelled = false;
    void getPushPermissionState().then((permission) => {
      if (cancelled) return;
      setState({ visible: !permission.granted, canAskAgain: permission.canAskAgain });
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const onEnable = useCallback(async () => {
    setBusy(true);
    try {
      const permission = await requestPushPermission();
      if (permission.granted) {
        await registerDevice();
        setState({ visible: false, canAskAgain: permission.canAskAgain });
        toast.success(t("push.enabled"));
      } else {
        setState({ visible: true, canAskAgain: permission.canAskAgain });
        if (!permission.canAskAgain) {
          toast.error(t("push.blocked"));
        }
      }
    } catch {
      toast.error(t("push.enableFailed"));
    } finally {
      setBusy(false);
    }
  }, [toast, t]);

  if (!state.visible) return null;

  return (
    <Card style={styles.card}>
      <Text style={[styles.title, typography.heading]}>
        {context === "booking" ? t("push.titleBooking") : t("push.titleAlerts")}
      </Text>
      <Text style={[styles.body, typography.body]}>
        {context === "booking" ? t("push.bodyBooking") : t("push.bodyAlerts")}
      </Text>
      <Button
        label={t("push.turnOn")}
        onPress={onEnable}
        loading={busy}
        fullWidth
        style={styles.action}
        testID="enable-push"
      />
      {!state.canAskAgain ? (
        <Text style={[styles.note, typography.caption]}>
          {t("push.noteBlocked", { app: t("common.appName") })}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.brand[50], borderColor: colors.brand[200] },
  title: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700] },
  action: { marginTop: spacing.md },
  note: { color: colors.ink[500], marginTop: spacing.sm },
});
