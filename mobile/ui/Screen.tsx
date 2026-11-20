import React from "react";
import {
  View,
  ViewStyle,
  useColorScheme,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text as RNText,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";

/**
 * Screen Component — Standard layout wrapper
 *
 * Handles:
 *  - Safe areas (notch, home indicator)
 *  - Status bar styling (auto dark/light)
 *  - Scrolling with keyboard avoidance
 *  - Proper background color
 *  - Consistent edge padding
 */

interface ScreenProps {
  children: React.ReactNode;
  padding?: number;
  paddingTop?: number;
  paddingHorizontal?: number;
  scroll?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export function Screen({
  children,
  padding = theme.spacing.base,
  paddingTop,
  paddingHorizontal = padding,
  scroll = false,
  style,
  testID,
}: ScreenProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;
  const insets = useSafeAreaInsets();

  // Status bar auto-colors
  React.useEffect(() => {
    StatusBar.setBarStyle(isDark ? "light-content" : "dark-content");
  }, [isDark]);

  const containerStyle = {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal,
    paddingTop: paddingTop ?? insets.top + theme.spacing.sm,
    paddingBottom: insets.bottom + theme.spacing.base,
  };

  const content = (
    <View
      style={[containerStyle, style]}
      testID={testID}
    >
      {children}
    </View>
  );

  if (!scroll) return content;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView
        scrollEnabled={scroll}
        contentContainerStyle={{
          flexGrow: 1,
          backgroundColor: colors.bg,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {content}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/**
 * Screen.Header — Top title region
 */
export function ScreenHeader({
  title,
  subtitle,
  action,
  style,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
}) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          marginBottom: theme.spacing.lg,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
        },
        style,
      ]}
    >
      <View style={{ flex: 1 }}>
        <RNText
          style={{
            ...theme.typography.heading1,
            color: colors.text,
            marginBottom: subtitle ? theme.spacing.xs : 0,
          }}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.3}
        >
          {title}
        </RNText>
        {subtitle && (
          <RNText
            style={{
              ...theme.typography.bodySmall,
              color: colors.textSecondary,
            }}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.3}
          >
            {subtitle}
          </RNText>
        )}
      </View>
      {action && <View>{action}</View>}
    </View>
  );
}

/**
 * Screen.Section — Vertical spacing + optional title
 */
export function ScreenSection({
  title,
  children,
  style,
}: {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          marginBottom: theme.spacing.lg,
        },
        style,
      ]}
    >
      {title && (
        <RNText
          style={{
            ...theme.typography.heading3,
            color: colors.text,
            marginBottom: theme.spacing.md,
            marginLeft: theme.spacing.xs,
          }}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.3}
        >
          {title}
        </RNText>
      )}
      {children}
    </View>
  );
}

export default Screen;
