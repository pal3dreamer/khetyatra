import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { colors, radius, spacing, typography, HIT_SIZE } from "../core/theme";

export interface FieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string | null;
  hint?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Field({
  label,
  error,
  hint,
  containerStyle,
  ...inputProps
}: FieldProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={[styles.label, typography.captionStrong]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.ink[300]}
        style={[styles.input, error ? styles.inputError : null]}
        {...inputProps}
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
  label: { color: colors.ink[700], marginBottom: spacing.xs },
  input: {
    minHeight: HIT_SIZE,
    borderWidth: 1,
    borderColor: colors.ink[200],
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.ink.white,
    color: colors.ink[900],
    ...typography.body,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, marginTop: spacing.xs },
  hint: { color: colors.ink[500], marginTop: spacing.xs },
});

export default Field;
