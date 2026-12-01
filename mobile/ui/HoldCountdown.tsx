import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import "@/core/i18n";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * The 15-minute hold countdown.
 *
 * The clock is anchored to the SERVER's `hold_expires_at`, not to the moment
 * the response arrived — a slow network must not silently shorten the guest's
 * payment window, and a device clock change must not extend it.
 */

export interface HoldCountdownProps {
  /** ISO timestamp from the server. */
  expiresAt: string;
  /** Called once when the hold expires. */
  onExpired?: () => void;
  testID?: string;
}

const TICK_MS = 1000;

export function remainingSeconds(expiresAt: string, now: number = Date.now()): number {
  const expiry = new Date(expiresAt).getTime();
  if (Number.isNaN(expiry)) return 0;
  return Math.max(0, Math.floor((expiry - now) / 1000));
}

export function formatRemaining(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function HoldCountdown({ expiresAt, onExpired, testID }: HoldCountdownProps) {
  const { t } = useTranslation();
  const [seconds, setSeconds] = useState(() => remainingSeconds(expiresAt));
  const expired = useRef(false);

  useEffect(() => {
    expired.current = false;
    setSeconds(remainingSeconds(expiresAt));

    const timer = setInterval(() => {
      const left = remainingSeconds(expiresAt);
      setSeconds(left);
      if (left <= 0 && !expired.current) {
        expired.current = true;
        clearInterval(timer);
        onExpired?.();
      }
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [expiresAt, onExpired]);

  const urgent = seconds <= 60;
  const done = seconds <= 0;

  return (
    <View
      style={[styles.container, urgent && styles.containerUrgent]}
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      <Text style={[styles.label, typography.captionStrong]}>
        {done ? t("checkout.holdExpired") : t("checkout.seatsHeldFor")}
      </Text>
      <Text style={[styles.time, typography.title, urgent && styles.timeUrgent]}>
        {done ? "0:00" : formatRemaining(seconds)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.ink.white,
    borderWidth: 1.5,
    borderColor: colors.brand[200],
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    alignItems: "center",
    gap: 2,
  },
  containerUrgent: { backgroundColor: colors.dangerBg, borderColor: colors.danger },
  label: { color: colors.ink[700] },
  time: { color: colors.brand[800] },
  timeUrgent: { color: colors.danger },
});
