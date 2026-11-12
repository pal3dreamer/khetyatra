import React from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, spacing, typography } from "../core/theme";
import { Button } from "./Button";

export interface EmptyStateProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Shown when a list has nothing in it — never a blank screen. */
export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  icon,
  style,
  testID,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]} testID={testID}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text style={[styles.title, typography.heading]}>{title}</Text>
      {message ? <Text style={[styles.message, typography.body]}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  icon: { marginBottom: spacing.xs },
  title: { color: colors.ink[900], textAlign: "center" },
  message: { color: colors.ink[500], textAlign: "center" },
  action: { marginTop: spacing.md },
});

export default EmptyState;
