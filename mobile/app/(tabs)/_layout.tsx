import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ColorValue } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { colors, typography } from "@/core/theme";
import { useAuthStore } from "@/core/auth-store";
import { notificationService } from "@/features/alerts/service";

/** Icon props are typed explicitly so the vector-icon colour prop is never widened. */
type TabIconProps = { color: ColorValue; size: number; focused: boolean };

/**
 * The bottom tab bar — role-aware (Phase 5).
 *
 * Everyone gets the five guest tabs; a host gains a Host console and an
 * admin gains an Admin console, each hidden with `href: null` for roles that
 * may not use it. Hiding is presentation only: the routes still exist, and
 * `app/_layout.tsx` enforces the role guard for direct deep links.
 *
 * One role, one console — `users.user_type` is a single value, so a user
 * never sees both console tabs.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const role = useAuthStore((s) => s.user?.user_type) ?? "guest";
  const isHost = role === "host" || role === "admin";
  const isAdmin = role === "admin";

  const unread = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationService.unreadCount(),
    refetchInterval: 60_000,
  });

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
          title: t("tabs.explore"),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "compass" : "compass-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: t("tabs.trips"),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "briefcase" : "briefcase-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: t("alerts.title"),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "warning" : "warning-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t("tabs.inbox"),
          tabBarBadge: unread.data && unread.data > 0 ? unread.data : undefined,
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons
              name={focused ? "notifications" : "notifications-outline"}
              size={size}
              color={String(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="host"
        options={{
          title: t("tabs.host"),
          href: isHost ? "/host" : null,
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "business" : "business-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: t("tabs.admin"),
          href: isAdmin ? "/admin" : null,
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "shield-checkmark" : "shield-checkmark-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("profile.title"),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <Ionicons name={focused ? "person" : "person-outline"} size={size} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
