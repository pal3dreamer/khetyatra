import React from "react";
import { View, ViewStyle, useColorScheme } from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * OrderSummary — Display order/report summary with totals
 * Typically used in bottom sheets or modals before submission
 */

interface SummaryRow {
  label: string;
  value: string | number;
  highlight?: boolean;
}

interface OrderSummaryProps {
  title: string;
  rows: SummaryRow[];
  total?: { label: string; value: string | number };
  style?: ViewStyle;
}

export function OrderSummary({
  title,
  rows,
  total,
  style,
}: OrderSummaryProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.base,
          gap: theme.spacing.md,
          ...theme.elevation.card,
        },
        style,
      ]}
    >
      {/* Title */}
      <Text variant="heading3" color={colors.text}>
        {title}
      </Text>

      {/* Rows */}
      <View style={{ gap: theme.spacing.sm }}>
        {rows.map((row, idx) => (
          <View
            key={idx}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: theme.spacing.xs,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Text
              variant={row.highlight ? "bodyBold" : "body"}
              color={colors.textSecondary}
            >
              {row.label}
            </Text>
            <Text
              variant={row.highlight ? "bodyBold" : "body"}
              color={row.highlight ? colors.brandGreen : colors.text}
            >
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Total */}
      {total && (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingTop: theme.spacing.md,
            borderTopWidth: 2,
            borderTopColor: colors.border,
          }}
        >
          <Text variant="bodyBold" color={colors.text}>
            {total.label}
          </Text>
          <Text variant="heading3" color={colors.brandGreen}>
            {total.value}
          </Text>
        </View>
      )}
    </View>
  );
}

export default OrderSummary;
