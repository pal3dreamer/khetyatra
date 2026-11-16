import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "../core/theme";
import i18n from "../core/i18n";
import { Button } from "./Button";

interface Props {
  children?: React.ReactNode;
  reset: () => void;
}

/**
 * Last-resort boundary. A render crash must not show a white screen with no
 * way out — the user gets an explanation and a retry.
 */
export class ErrorBoundary extends React.Component<Props> {
  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  state: { error: Error | null } = { error: null };

  componentDidCatch(error: Error, info: any) {
    // Never log tokens — only the error and the component stack.
    console.error("[ErrorBoundary]", error.message, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <View style={styles.container}>
        <Text style={[styles.title, typography.title]}>{i18n.t("errorBoundary.title")}</Text>
        <Text style={[styles.message, typography.body]}>{i18n.t("errorBoundary.message")}</Text>
        {__DEV__ ? <Text style={[styles.detail, typography.caption]}>{error.message}</Text> : null}
        <Button label={i18n.t("errorBoundary.reload")} onPress={this.props.reset} variant="secondary" />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: colors.ink[50],
  },
  title: { color: colors.ink[900], textAlign: "center" },
  message: { color: colors.ink[500], textAlign: "center" },
  detail: {
    color: colors.ink[700],
    backgroundColor: colors.ink[100],
    borderRadius: radius.sm,
    padding: spacing.sm,
    textAlign: "center",
  },
});

export default ErrorBoundary;
