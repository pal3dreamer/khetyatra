import React from "react";
import { View, ViewStyle, useColorScheme } from "react-native";
import { theme } from "../core/theme-v3";
import { Text } from "./Text";

/**
 * ErrorBoundary — Catches rendering errors gracefully
 */

interface ErrorBoundaryState {
  error: Error | null;
  errorInfo: { componentStack: string } | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
    this.setState({ error, errorInfo });
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorFallback
          error={this.state.error}
          retry={() => this.setState({ error: null, errorInfo: null })}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * ErrorFallback — Friendly error UI
 */

function ErrorFallback({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        justifyContent: "center",
        alignItems: "center",
        padding: theme.spacing.base,
        gap: theme.spacing.lg,
      }}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLabel={`Error: ${error.message}`}
    >
      <View
        style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: colors.error,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text variant="heading1" color="#FFFFFF">
          ⚠️
        </Text>
      </View>

      <Text variant="heading2" color={colors.text} style={{ textAlign: "center" }}>
        Something went wrong
      </Text>

      <Text
        variant="bodySmall"
        color={colors.textSecondary}
        style={{ textAlign: "center" }}
      >
        {error.message}
      </Text>

      <Pressable
        onPress={retry}
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: colors.brandGreen,
          borderRadius: theme.radius.md,
        }}
      >
        <Text variant="label" color="#FFFFFF">
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

import { Pressable } from "react-native";

export default ErrorBoundary;
