import React, { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { notificationService } from "@/features/alerts/service";
import { Button, Card, Chip, EmptyState, Screen, SkeletonCard } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors, spacing, typography } from "@/core/theme";
import type { AppNotification } from "@khetyatra/shared";

/**
 * The notification centre.
 *
 * Read-state is the server's, and it survives a restart: the app never keeps
 * a local "read" flag that could disagree with the backend.
 */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const query = useQuery({
    queryKey: ["notifications", { unreadOnly }],
    queryFn: () => notificationService.list({ unread: unreadOnly, limit: 50 }),
  });

  const notifications = query.data?.items ?? [];

  const onRefresh = useCallback(async () => {
    try {
      await query.refetch();
      await queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("notifications.refreshFailed"));
    }
  }, [query, queryClient, toast, t]);

  const onOpen = async (notification: AppNotification) => {
    try {
      if (!notification.isRead) {
        await notificationService.markRead(notification.id);
        void queryClient.invalidateQueries({ queryKey: ["notifications"] });
        void queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
      }
    } catch {
      // Opening the detail matters more than the read receipt.
    }
  };

  const onMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      await queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
      toast.success(t("notifications.allRead"));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("notifications.markReadFailed"));
    }
  };

  const severityTone = (severity: string) =>
    severity === "emergency" || severity === "warning" ? "danger" : "neutral";

  return (
    <Screen
      title={t("notifications.title")}
      scroll={false}
      headerRight={
        <Button label={t("notifications.readAll")} variant="ghost" onPress={onMarkAllRead} testID="read-all" />
      }
    >
      <View style={styles.filterRow}>
        <Chip
          label={t("common.all")}
          selected={!unreadOnly}
          onPress={() => setUnreadOnly(false)}
          tone="brand"
        />
        <Chip
          label={t("notifications.unread")}
          selected={unreadOnly}
          onPress={() => setUnreadOnly(true)}
          tone="brand"
        />
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.brand[700]}
          />
        }
        ListEmptyComponent={
          query.isLoading ? (
            <View style={styles.list}>
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </View>
          ) : query.error ? (
            <EmptyState
              title={t("notifications.loadError")}
              message={query.error instanceof ApiError ? query.error.message : t("common.pleaseTryAgain")}
              actionLabel={t("common.retry")}
              onAction={() => void query.refetch()}
            />
          ) : (
            <EmptyState
              title={t("notifications.emptyTitle")}
              message={t("notifications.emptyMessage")}
            />
          )
        }
        renderItem={({ item }) => (
          <Card
            onPress={() => {
              void onOpen(item);
              // The push contract's deep_link is derived from these same ids
              // server-side, so the inbox routes on them directly (F6.3).
              const route = item.warningId
                ? `/alerts/warning/${item.warningId}`
                : item.bookingId
                  ? `/trips/${item.bookingId}`
                  : null;
              if (route) router.push(route as any);
            }}
            style={item.isRead ? styles.read : undefined}
          >
            <View style={styles.itemHeader}>
              <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                {item.title}
              </Text>
              <Chip
                label={t(`notifications.severity.${item.severity}`, { defaultValue: item.severity })}
                tone={severityTone(item.severity) as any}
              />
            </View>
            <Text style={[styles.message, typography.body]} numberOfLines={3}>
              {item.message}
            </Text>
            {!item.isRead ? <View style={styles.unreadDot} /> : null}
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: "row", gap: spacing.sm },
  list: { padding: spacing.base, gap: spacing.md },
  itemHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  itemTitle: { color: colors.ink[900], flex: 1 },
  message: { color: colors.ink[700], marginTop: spacing.xs },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand[500],
    marginTop: spacing.sm,
  },
  read: { opacity: 0.75 },
});
