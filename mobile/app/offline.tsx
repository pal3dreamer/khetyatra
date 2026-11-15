import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient, type QueryCache } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useTranslation } from "react-i18next";

import { warningService } from "@/features/alerts/service";
import { Card, Chip, Screen } from "@/ui";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * The offline screen (F9).
 *
 * Reachable with zero network: it renders the last-cached alerts (the TanStack
 * cache is persisted to AsyncStorage), the emergency numbers that must never
 * depend on a server, and *when* that data was saved — the spec requires the
 * data time, because a stale warning is only useful if you know it is stale.
 * Cached farm details contribute the host's emergency number.
 */

interface FarmContact {
  slug: string;
  title: string;
  emergencyContact: string;
}

/** Farm *details* only — availability/risk sub-queries share the "farm" prefix. */
function collectFarmContacts(cache: QueryCache): FarmContact[] {
  const out: FarmContact[] = [];
  for (const query of cache.getAll()) {
    const [root, slug, ...rest] = query.queryKey as [unknown, unknown, ...unknown[]];
    if (root !== "farm" || typeof slug !== "string" || rest.length > 0) continue;
    const farm = query.state.data as { title?: string; emergencyContact?: string } | undefined;
    if (farm?.emergencyContact && farm.title) {
      out.push({ slug, title: farm.title, emergencyContact: farm.emergencyContact });
    }
  }
  return out.slice(0, 3);
}

export default function OfflineScreen() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const cached = useQuery({
    queryKey: ["warnings", { status: "Active" }],
    queryFn: () => warningService.list({ status: "Active", limit: 10 }),
    // Never hit the network here — this screen is for when the network is gone.
    networkMode: "always",
    retry: false,
    staleTime: Infinity,
  });

  const warnings = cached.data?.items ?? [];

  // Farm host phone numbers come from whatever farm details are cached. The
  // cache hydrates asynchronously on a cold start, so subscribe rather than
  // read once.
  const [contacts, setContacts] = useState<FarmContact[]>([]);
  useEffect(() => {
    const read = () => {
      const next = collectFarmContacts(queryClient.getQueryCache());
      // Only update when the content changes: cache churn (e.g. a query being
      // garbage-collected) must not re-render this screen into a loop.
      setContacts((prev) =>
        prev.length === next.length &&
        prev.every((p, i) => p.slug === next[i].slug && p.emergencyContact === next[i].emergencyContact)
          ? prev
          : next
      );
    };
    read();
    return queryClient.getQueryCache().subscribe(read);
  }, [queryClient]);

  const locale = i18n.language === "hi" ? "hi-IN" : "en-IN";
  const lastUpdated =
    cached.dataUpdatedAt > 0
      ? new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(cached.dataUpdatedAt))
      : null;

  const appVersion = Constants.expoConfig?.version;

  return (
    <Screen title={t("offline.title")} subtitle={t("offline.subtitle")} testID="offline-screen">
      <View style={styles.emergency} testID="offline-emergency">
        <Text style={[styles.emergencyTitle, typography.heading]}>{t("offline.emergency")}</Text>
        <Text style={[styles.emergencyBody, typography.body]}>{t("offline.allEmergencies")}</Text>
        <Text style={[styles.emergencyBody, typography.body]}>{t("offline.stateControlRoom")}</Text>
        <Text style={[styles.emergencyBody, typography.body]}>{t("offline.womenHelpline")}</Text>
        {contacts.map((c) => (
          <Text key={c.slug} style={[styles.emergencyBody, typography.body]}>
            {t("offline.farmHost", { title: c.title })}: {c.emergencyContact}
          </Text>
        ))}
      </View>

      <Card>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("offline.savedAlerts")}</Text>
          {lastUpdated ? (
            <Text style={[styles.timestamp, typography.caption]} testID="offline-last-updated">
              {t("offline.lastUpdated", { when: lastUpdated })}
            </Text>
          ) : null}
        </View>
        {warnings.length === 0 ? (
          <Text style={[styles.body, typography.body]}>{t("offline.empty")}</Text>
        ) : (
          warnings.map((w) => (
            <View key={w.id} style={styles.item} testID="offline-alert">
              <View style={styles.itemHeader}>
                <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                  {w.title}
                </Text>
                <Chip
                  label={w.severity}
                  tone={w.severity === "Critical" || w.severity === "High" ? "danger" : "warning"}
                />
              </View>
              <Text style={styles.muted}>{w.farmName ?? t("offline.areaWide")}</Text>
            </View>
          ))
        )}
      </Card>

      <Text style={[styles.footnote, typography.caption]}>{t("offline.disclaimer")}</Text>
      {appVersion ? (
        <Text style={[styles.footnote, typography.caption]} testID="offline-version">
          {t("offline.appVersion", { version: appVersion })}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  emergency: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.lg,
    padding: spacing.base,
    gap: spacing.xs,
  },
  emergencyTitle: { color: colors.danger },
  emergencyBody: { color: colors.ink[900] },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionTitle: { color: colors.ink[900] },
  timestamp: { color: colors.ink[500], flexShrink: 1, textAlign: "right" },
  body: { color: colors.ink[700] },
  item: {
    borderTopWidth: 1,
    borderTopColor: colors.ink[100],
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
  },
  itemHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  itemTitle: { color: colors.ink[900], flex: 1 },
  muted: { color: colors.ink[500], ...typography.caption },
  footnote: { color: colors.ink[500], textAlign: "center" },
});
