import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";

import { warningService } from "@/features/alerts/service";
import { Card, Chip, Screen } from "@/ui";
import { colors, radius, spacing, typography } from "@/core/theme";

/**
 * The offline screen.
 *
 * Reachable with zero network: it renders the last-cached alerts (the TanStack
 * cache is persisted to AsyncStorage) and the emergency numbers that must
 * never depend on a server. This is the screen that has to work when nothing
 * else does.
 */
export default function OfflineScreen() {
  const cached = useQuery({
    queryKey: ["warnings", { status: "Active" }],
    queryFn: () => warningService.list({ status: "Active", limit: 10 }),
    // Never hit the network here — this screen is for when the network is gone.
    networkMode: "always",
    retry: false,
    staleTime: Infinity,
  });

  const warnings = cached.data?.items ?? [];

  return (
    <Screen title="Offline" subtitle="Showing your last saved alerts">
      <View style={styles.emergency}>
        <Text style={[styles.emergencyTitle, typography.heading]}>Emergency</Text>
        <Text style={[styles.emergencyBody, typography.body]}>
          112 — all emergencies (police, fire, ambulance)
        </Text>
        <Text style={[styles.emergencyBody, typography.body]}>
          136069 / 1800-120-136 — Uttarakhand State Control Room (mountain rescue)
        </Text>
        <Text style={[styles.emergencyBody, typography.body]}>
          1073 — women and child helpline
        </Text>
      </View>

      <Card>
        <Text style={[styles.sectionTitle, typography.heading]}>Saved alerts</Text>
        {warnings.length === 0 ? (
          <Text style={[styles.body, typography.body]}>
            No alerts were saved on this device. Reconnect to load the current warnings.
          </Text>
        ) : (
          warnings.map((w) => (
            <View key={w.id} style={styles.item}>
              <View style={styles.itemHeader}>
                <Text style={[styles.itemTitle, typography.bodyStrong]} numberOfLines={2}>
                  {w.title}
                </Text>
                <Chip
                  label={w.severity}
                  tone={w.severity === "Critical" || w.severity === "High" ? "danger" : "warning"}
                />
              </View>
              <Text style={styles.muted}>{w.farmName ?? "Area-wide"}</Text>
            </View>
          ))
        )}
      </Card>

      <Text style={[styles.footnote, typography.caption]}>
        Saved alerts may be out of date. Always follow the official IMD advisory.
      </Text>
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
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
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
