import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ColorValue } from "react-native";
import { colors, typography } from "@/core/theme";

/** Icon props are typed explicitly so the vector-icon colour prop is never widened. */
type TabIconProps = { color: ColorValue; size: number; focused: boolean };

/**
 * The bottom tab bar.
 *
 * Four tabs, matching the app's four jobs: explore, my trips, alerts, profile.
 * Icons come from the bundled vector-icons font (no extra install, no network).
 */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.ink.white },
        headerTitleStyle: { color: colors.ink[900], ...typography.heading },
        headerTintColor: colors.brand[700],
        tabBarActiveTintColor: colors.brand[700],
        tabBarInactiveTintColor: colors.ink[500],
        tabBarStyle: {
          backgroundColor: colors.ink.white,
          borderTopColor: colors.ink[200],
        },
        tabBarLabelStyle: typography.caption,
        sceneStyle: { backgroundColor: colors.ink[50] },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "compass" : "compass-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: "Trips",
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "briefcase" : "briefcase-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "warning" : "warning-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "person" : "person-outline"} size={size} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
