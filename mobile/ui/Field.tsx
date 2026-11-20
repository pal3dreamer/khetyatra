import React from "react";
import {
  View,
  ViewStyle,
  useColorScheme,
  Pressable,
  TextInput as RNTextInput,
  TextInputProps as RNTextInputProps,
} from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * Field Component — Text input with label, hint, error
 * Accessible form field with clear state management
 */

interface FieldProps extends RNTextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}

export function Field({
  label,
  hint,
  error,
  required = false,
  icon,
  style,
  testID,
  ...inputProps
}: FieldProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;
  const [isFocused, setIsFocused] = React.useState(false);

  const borderColor = error
    ? colors.error
    : isFocused
    ? colors.brandGreen
    : colors.border;

  return (
    <View style={[{ marginBottom: theme.spacing.md }, style]} testID={testID}>
      {label && (
        <View style={{ marginBottom: theme.spacing.xs, flexDirection: "row" }}>
          <Text variant="label" color={colors.text}>
            {label}
          </Text>
          {required && (
            <Text variant="label" color={colors.error}>
              {" "}
              *
            </Text>
          )}
        </View>
      )}

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: 1,
          borderColor,
          borderRadius: theme.radius.md,
          backgroundColor: colors.surface,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          gap: theme.spacing.sm,
          minHeight: theme.HIT_SIZE,
        }}
      >
        {icon}
        <RNTextInput
          {...inputProps}
          onFocus={(e) => {
            setIsFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={{
            flex: 1,
            ...theme.typography.body,
            color: colors.text,
            minHeight: 20,
            padding: 0,
          }}
          placeholderTextColor={colors.textTertiary}
          cursorColor={colors.brandGreen}
          selectionColor={colors.brandGreenLight}
        />
      </View>

      {hint && !error && (
        <Text
          variant="bodySmall"
          color={colors.textSecondary}
          style={{ marginTop: theme.spacing.xs }}
        >
          {hint}
        </Text>
      )}

      {error && (
        <Text
          variant="bodySmall"
          color={colors.error}
          style={{ marginTop: theme.spacing.xs }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

export default Field;
