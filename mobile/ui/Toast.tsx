import React from "react";
import {
  View,
  ViewStyle,
  useColorScheme,
  Pressable,
  Modal,
  Animated,
} from "react-native";
import { theme } from "../core/theme-v3";
import { Text } from "./Text";
import { Button } from "./Button";

/**
 * Toast Component — Non-modal notifications
 * Auto-dismiss, stacked, accessible
 */

export type ToastType = "info" | "success" | "warning" | "error";

interface ToastProps {
  message: string;
  type?: ToastType;
  action?: { label: string; onPress: () => void };
  duration?: number;
  onDismiss?: () => void;
  testID?: string;
}

export function Toast({
  message,
  type = "info",
  action,
  duration = 3000,
  onDismiss,
  testID,
}: ToastProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;
  const [visible, setVisible] = React.useState(true);

  const typeColors: Record<ToastType, string> = {
    info: colors.info,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
  };

  React.useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setVisible(false);
        onDismiss?.();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onDismiss]);

  if (!visible) return null;

  return (
    <View
      style={{
        position: "absolute",
        bottom: theme.spacing.lg,
        left: theme.spacing.base,
        right: theme.spacing.base,
        backgroundColor: colors.surface,
        borderRadius: theme.radius.md,
        borderLeftWidth: 4,
        borderLeftColor: typeColors[type],
        padding: theme.spacing.md,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: theme.spacing.md,
        ...theme.elevation.float,
      }}
      testID={testID}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLabel={`${type}: ${message}`}
    >
      <Text variant="body" style={{ flex: 1 }}>
        {message}
      </Text>
      {action && (
        <Pressable
          onPress={() => {
            action.onPress();
            setVisible(false);
            onDismiss?.();
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text variant="label" color={colors.brandGreen}>
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * ConfirmDialog — Modal confirmation with destructive action warning
 */

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  testID?: string;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
  testID,
}: ConfirmDialogProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      testID={testID}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          justifyContent: "center",
          alignItems: "center",
          padding: theme.spacing.base,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: theme.radius.xl,
            padding: theme.spacing.lg,
            width: "100%",
            maxWidth: 320,
            gap: theme.spacing.md,
            ...theme.elevation.sheet,
          }}
        >
          <Text variant="heading3" color={colors.text}>
            {title}
          </Text>

          <Text variant="body" color={colors.textSecondary}>
            {message}
          </Text>

          <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
            <Button
              variant="secondary"
              size="md"
              style={{ flex: 1 }}
              onPress={onCancel}
            >
              {cancelLabel}
            </Button>
            <Button
              variant={destructive ? "destructive" : "primary"}
              size="md"
              style={{ flex: 1 }}
              onPress={onConfirm}
            >
              {confirmLabel}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default Toast;
