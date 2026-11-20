import React from "react";
import { View, useColorScheme, Pressable, Text as RNText } from "react-native";
import { colors, spacing, typography } from "../core/theme";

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
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.ink[50],
        justifyContent: "center",
        alignItems: "center",
        padding: spacing.base,
        gap: spacing.lg,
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
          backgroundColor: colors.danger,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <RNText style={{ fontSize: 40 }}>⚠️</RNText>
      </View>

      <RNText
        style={[typography.heading, { color: colors.ink[900], textAlign: "center" }]}
      >
        Something went wrong
      </RNText>

      <RNText
        style={[
          typography.bodySmall,
          { color: colors.ink[500], textAlign: "center" },
        ]}
      >
        {error.message}
      </RNText>

      <Pressable
        onPress={retry}
        style={{
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          backgroundColor: colors.brand[600],
          borderRadius: 14,
        }}
      >
        <RNText
          style={[typography.bodyStrong, { color: colors.ink.white }]}
        >
          Try again
        </RNText>
      </Pressable>
    </View>
  );
}

export default ErrorBoundary;
