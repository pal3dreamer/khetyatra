import React from "react";
import { StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ColorValue } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { colors, typography } from "@/core/theme";
import { useAuthStore } from "@/core/auth-store";
import { notificationService } from "@/features/alerts/service";
import { GUEST_MODE } from "@/core/guest-mode";

/** Icon props are typed explicitly so the vector-icon colour prop is never widened. */
type TabIconProps = { color: ColorValue; size: number; focused: boolean };

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

/**
 * Icon in a focus pill — the selected tab fills with brand green and the icon
 * uses a tonal fill, while unselected tabs keep the outline glyph.
 */
function TabIcon({
  color,
  size,
  focused,
  name,
  focusedName,
}: TabIconProps & { name: IoniconName; focusedName: IoniconName }) {
  return (
    <View style={[styles.pill, focused && styles.pillActive]}>
      <Ionicons
        name={focused ? focusedName : name}
        size={size}
        color={focused ? colors.brand[900] : typeof color === "string" ? color : colors.ink[500]}
      />
    </View>
  );
}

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
    enabled: !GUEST_MODE,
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
          backgroundColor: colors.glass.panel,
          borderTopColor: colors.ink[200],
          borderTopWidth: 1,
          paddingTop: 6,
          shadowColor: colors.ink[900],
          shadowOpacity: 0.1,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -6 },
          elevation: 16,
        },
        tabBarLabelStyle: { ...typography.caption, fontSize: 11, lineHeight: 14 },
        sceneStyle: { backgroundColor: colors.ink[50] },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.explore"),
          headerShown: false,
          tabBarIcon: (p: TabIconProps) => <TabIcon {...p} name="compass-outline" focusedName="compass" />,
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: t("tabs.trips"),
          href: GUEST_MODE ? null : "/trips",
          tabBarIcon: (p: TabIconProps) => <TabIcon {...p} name="briefcase-outline" focusedName="briefcase" />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: t("alerts.title"),
          headerShown: false,
          tabBarIcon: (p: TabIconProps) => <TabIcon {...p} name="warning-outline" focusedName="warning" />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t("tabs.inbox"),
          href: GUEST_MODE ? null : "/notifications",
          tabBarBadge: unread.data && unread.data > 0 ? unread.data : undefined,
          tabBarIcon: (p: TabIconProps) => <TabIcon {...p} name="notifications-outline" focusedName="notifications" />,
        }}
      />
      <Tabs.Screen
        name="host"
        options={{
          title: t("tabs.host"),
          href: isHost ? "/host" : null,
          tabBarIcon: (p: TabIconProps) => <TabIcon {...p} name="business-outline" focusedName="business" />,
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: t("tabs.admin"),
          href: isAdmin ? "/admin" : null,
          tabBarIcon: (p: TabIconProps) => (
            <TabIcon {...p} name="shield-checkmark-outline" focusedName="shield-checkmark" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("profile.title"),
          headerShown: false,
          tabBarIcon: (p: TabIconProps) => <TabIcon {...p} name="person-outline" focusedName="person" />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 58,
    height: 30,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  pillActive: { backgroundColor: colors.brand[100] },
});
