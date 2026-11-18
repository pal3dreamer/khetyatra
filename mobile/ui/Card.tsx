import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius, spacing, typography, elevation } from "../core/theme";

export interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  testID?: string;
}

export function Card({ children, onPress, style, padded = true, testID }: CardProps) {
  const content = (
    <View style={[styles.card, padded && styles.padded, style]}>{children}</View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.94 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {content}
    </Pressable>
  );
}

export function CardTitle({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[styles.title, typography.heading, style]}>{children}</Text>;
}

export function CardBody({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[styles.body, typography.body, style]}>{children}</Text>;
}

export function Divider({ style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.ink.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.ink[200],
    ...elevation.card,
  },
  padded: { padding: spacing.base },
  title: { color: colors.ink[900], marginBottom: spacing.xs },
  body: { color: colors.ink[700] },
  divider: { height: 1, backgroundColor: colors.ink[100], marginVertical: spacing.md },
});

export default Card;
