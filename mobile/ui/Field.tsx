import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { colors, radius, spacing, typography, elevation, HIT_SIZE } from "../core/theme";

export interface FieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string | null;
  hint?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

/** Warm sunken inputs: bone fill at rest, white + brand ring on focus. */
export function Field({ label, error, hint, containerStyle, ...inputProps }: FieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={[styles.label, typography.captionStrong]}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={colors.ink[500]}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && !error ? styles.inputFocused : null,
          error ? styles.inputError : null,
        ]}
      />
      {error ? (
        <Text style={[styles.error, typography.caption]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hint, typography.caption]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.base },
  label: { color: colors.ink[700], marginBottom: spacing.xs, letterSpacing: 0.3 },
  input: {
    minHeight: HIT_SIZE,
    borderWidth: 1.5,
    borderColor: colors.ink[200],
    borderRadius: radius.lg,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    backgroundColor: colors.ink[100],
    color: colors.ink[900],
    ...typography.body,
  },
  inputFocused: {
    backgroundColor: colors.ink.white,
    borderColor: colors.brand[500],
    ...elevation.card,
  },
  inputError: { borderColor: colors.danger, backgroundColor: colors.dangerBg },
  error: { color: colors.danger, marginTop: spacing.xs },
  hint: { color: colors.ink[500], marginTop: spacing.xs },
});

export default Field;
