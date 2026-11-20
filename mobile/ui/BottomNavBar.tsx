import React from "react";
import { View, Pressable, useColorScheme, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "../core/theme";
import { Text } from "./Text";

/**
 * BottomNavBar — Material 3 Expressive style
 * 5 items max, labels always visible, icons + text
 * Elevated, translucent, thumb-first
 */

interface NavItem {
  id: string;
  label: string;
  icon: string; // Ionicons name
  badge?: number;
}

interface BottomNavBarProps {
  items: NavItem[];
  active: string;
  onPress: (id: string) => void;
}

export function BottomNavBar({ items, active, onPress }: BottomNavBarProps) {
  const isDark = useColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const colors = isDark ? theme.colors.ink : { ...theme.colors.ink };

  const activeItem = items.find((i) => i.id === active);

  return (
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: theme.colors.ink.white,
        borderTopWidth: 1,
        borderTopColor: theme.colors.ink[100],
        paddingBottom: insets.bottom,
        paddingHorizontal: 0,
        ...theme.elevation.float,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          alignItems: "center",
          paddingTop: theme.spacing.sm,
          paddingBottom: theme.spacing.sm,
          height: 56 + insets.bottom,
        }}
      >
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <Pressable
              key={item.id}
              onPress={() => onPress(item.id)}
              style={({ pressed }) => [
                {
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  gap: theme.spacing.xxs,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
            >
              <View style={{ position: "relative" }}>
                <Ionicons
                  name={item.icon as any}
                  size={24}
                  color={
                    isActive ? theme.colors.brand[600] : theme.colors.ink[500]
                  }
                />
                {item.badge !== undefined && item.badge > 0 && (
                  <View
                    style={{
                      position: "absolute",
                      top: -6,
                      right: -6,
                      backgroundColor: theme.colors.danger,
                      borderRadius: 10,
                      minWidth: 20,
                      height: 20,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      variant="captionStrong"
                      color={theme.colors.ink.white}
                      style={{ fontSize: 11 }}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                    </Text>
                  </View>
                )}
              </View>

              <Text
                variant="overline"
                color={isActive ? theme.colors.brand[600] : theme.colors.ink[500]}
                style={{ fontSize: 11 }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default BottomNavBar;
