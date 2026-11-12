import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { colors, spacing, typography } from "../core/theme";

export interface ScreenProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  /** Render a scroll view (default) or a plain flex container. */
  scroll?: boolean;
  edges?: Edge[];
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * The page frame: safe-area insets, a consistent header, and a content area
 * that never sits under the notch or the home indicator.
 */
export function Screen({
  children,
  title,
  subtitle,
  scroll = true,
  edges = ["top", "left", "right"],
  headerRight,
  footer,
  contentStyle,
  testID,
}: ScreenProps) {
  const header = title ? (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={[styles.title, typography.display]} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={[styles.subtitle, typography.caption]}>{subtitle}</Text> : null}
      </View>
      {headerRight}
    </View>
  ) : null;

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, styles.content, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={edges} testID={testID}>
      {header}
      {body}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink[50] },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  headerText: { flex: 1 },
  title: { color: colors.ink[900] },
  subtitle: { color: colors.ink[500], marginTop: spacing.xxs },
  content: { paddingHorizontal: spacing.base, paddingBottom: spacing.xxl, gap: spacing.base },
  footer: {
    padding: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.ink[200],
    backgroundColor: colors.ink.white,
  },
});

export default Screen;
