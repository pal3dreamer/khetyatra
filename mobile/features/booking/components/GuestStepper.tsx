import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { colors, radius, spacing, typography } from "@/core/theme";
import { HIT_SIZE } from "@/core/theme";

/**
 * The guest stepper.
 *
 * The upper bound is the server's `availableSeats` — the client must not let
 * a guest pick more seats than exist, or the hold will fail with a 409.
 */

export interface GuestStepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  /** Shown when the guest is at the seat limit. */
  hint?: string;
  testID?: string;
}

export function GuestStepper({
  value,
  min = 1,
  max,
  onChange,
  hint,
  testID,
}: GuestStepperProps) {
  const { t } = useTranslation();
  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.row}>
        <View style={styles.labelGroup}>
          <Text style={[styles.label, typography.bodyStrong]}>{t("guest.label")}</Text>
          <Text style={[styles.hint, typography.caption]}>
            {max > 0 ? t("guest.maxOnDates", { max }) : t("guest.noSeats")}
          </Text>
        </View>
        <View style={styles.controls}>
          <Pressable
            onPress={() => canDecrease && onChange(value - 1)}
            disabled={!canDecrease}
            accessibilityRole="button"
            accessibilityLabel={t("guest.fewer")}
            accessibilityState={{ disabled: !canDecrease }}
            style={[styles.button, !canDecrease && styles.buttonDisabled]}
            testID="guest-decrease"
          >
            <Text style={[styles.buttonText, !canDecrease && styles.buttonTextDisabled]}>−</Text>
          </Pressable>
          <Text style={[styles.value, typography.heading]} testID="guest-value">
            {value}
          </Text>
          <Pressable
            onPress={() => canIncrease && onChange(value + 1)}
            disabled={!canIncrease}
            accessibilityRole="button"
            accessibilityLabel={t("guest.more")}
            accessibilityState={{ disabled: !canIncrease }}
            style={[styles.button, !canIncrease && styles.buttonDisabled]}
            testID="guest-increase"
          >
            <Text style={[styles.buttonText, !canIncrease && styles.buttonTextDisabled]}>+</Text>
          </Pressable>
        </View>
      </View>
      {hint ? <Text style={[styles.footnote, typography.caption]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.ink[200],
    padding: spacing.base,
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  labelGroup: { flex: 1 },
  label: { color: colors.ink[900] },
  hint: { color: colors.ink[500], marginTop: 2 },
  controls: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  button: {
    width: HIT_SIZE,
    height: HIT_SIZE,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.brand[300],
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: { borderColor: colors.ink[200] },
  buttonText: { color: colors.brand[700], fontSize: 20, lineHeight: 24 },
  buttonTextDisabled: { color: colors.ink[200] },
  value: { color: colors.ink[900], minWidth: 24, textAlign: "center" },
  footnote: { color: colors.ink[500], marginTop: spacing.sm },
});
