import React from "react";
import {
  View,
  ViewStyle,
  useColorScheme,
  Pressable,
  FlatList,
} from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * Chip Component — Selectable tags, filters, categories
 * Supports multi-select with visual feedback
 */

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  variant?: "default" | "filled" | "outlined";
  icon?: React.ReactNode;
  onDelete?: () => void;
  style?: ViewStyle;
  testID?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  variant = "default",
  icon,
  onDelete,
  style,
  testID,
}: ChipProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const baseStyle = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    gap: theme.spacing.xs,
    minHeight: theme.HIT_SIZE,
  };

  const variantStyle =
    variant === "filled"
      ? {
          backgroundColor: selected ? colors.brandGreen : colors.surface,
          borderWidth: 0,
        }
      : variant === "outlined"
      ? {
          backgroundColor: "transparent",
          borderWidth: 1,
          borderColor: selected ? colors.brandGreen : colors.border,
        }
      : {
          backgroundColor: selected ? colors.brandGreen : colors.surfaceVariant,
          borderWidth: 0,
        };

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      testID={testID}
      style={({ pressed }) => [
        baseStyle,
        variantStyle,
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {icon && <View>{icon}</View>}
      <Text
        variant="label"
        color={selected ? colors.bg : colors.text}
        numberOfLines={1}
      >
        {label}
      </Text>
      {onDelete && (
        <Pressable
          onPress={onDelete}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text color={selected ? colors.bg : colors.text}>×</Text>
        </Pressable>
      )}
    </Pressable>
  );
}

/**
 * ChipGroup — Multiple chips with optional selection handling
 */

interface ChipGroupProps {
  chips: { label: string; id: string; icon?: React.ReactNode }[];
  selected?: string | string[];
  onSelect?: (id: string) => void;
  multi?: boolean;
  style?: ViewStyle;
}

export function ChipGroup({
  chips,
  selected = [],
  onSelect,
  multi = false,
  style,
}: ChipGroupProps) {
  const selectedArray = Array.isArray(selected) ? selected : [selected];

  return (
    <View
      style={[
        {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: theme.spacing.sm,
        },
        style,
      ]}
    >
      {chips.map((chip) => (
        <Chip
          key={chip.id}
          label={chip.label}
          icon={chip.icon}
          selected={selectedArray.includes(chip.id)}
          onPress={() => {
            if (!onSelect) return;
            if (multi) {
              onSelect(chip.id);
            } else {
              onSelect(chip.id);
            }
          }}
        />
      ))}
    </View>
  );
}

export default Chip;
