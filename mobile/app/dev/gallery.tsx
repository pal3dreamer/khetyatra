import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button, Card, CardBody, CardTitle, Chip, EmptyState, Field, SafetyBadge, Screen, Skeleton } from "@/ui";
import { colors, spacing, typography } from "@/core/theme";
import { RISK_LEVELS } from "@khetyatra/shared";

/**
 * Component gallery (dev only).
 *
 * A single screen that renders every primitive in every state — the cheapest
 * possible way to spot a regression in the design system without booting a
 * whole flow. Reachable at /dev/gallery.
 */
export default function GalleryScreen() {
  const { t } = useTranslation();
  const [value, setValue] = React.useState("");

  return (
    <Screen title={t("gallery.title")} subtitle="Every primitive, every state">
      <Card>
        <CardTitle>Button</CardTitle>
        <View style={styles.row}>
          <Button label="Primary" onPress={() => {}} />
          <Button label="Secondary" variant="secondary" onPress={() => {}} />
        </View>
        <View style={styles.row}>
          <Button label="Ghost" variant="ghost" onPress={() => {}} />
          <Button label="Danger" variant="danger" onPress={() => {}} />
        </View>
        <View style={styles.row}>
          <Button label="Disabled" disabled onPress={() => {}} />
          <Button label="Loading" loading onPress={() => {}} />
        </View>
      </Card>

      <Card>
        <CardTitle>SafetyBadge</CardTitle>
        <CardBody>Colour is always paired with a word (D14).</CardBody>
        <View style={styles.row}>
          {[0, 1, 2, 3].map((level) => (
            <SafetyBadge key={level} level={level as 0 | 1 | 2 | 3} />
          ))}
        </View>
        <View style={styles.row}>
          {[0, 1, 2, 3].map((level) => (
            <SafetyBadge key={level} level={level as 0 | 1 | 2 | 3} size="sm" showMeaning />
          ))}
        </View>
      </Card>

      <Card>
        <CardTitle>Chip</CardTitle>
        <View style={styles.row}>
          <Chip label="Neutral" />
          <Chip label="Selected" selected onPress={() => {}} tone="brand" />
          <Chip label="Warning" tone="warning" />
          <Chip label="Danger" tone="danger" />
        </View>
      </Card>

      <Card>
        <CardTitle>Field</CardTitle>
        <Field label="Default" value={value} onChangeText={setValue} placeholder="Type here" />
        <Field label="With error" value="" onChangeText={() => {}} error="This field is required." />
        <Field label="With hint" value="" onChangeText={() => {}} hint="We never share this." />
      </Card>

      <Card>
        <CardTitle>Skeleton</CardTitle>
        <Skeleton height={14} width="80%" />
        <Skeleton height={14} width="60%" />
      </Card>

      <Card>
        <CardTitle>EmptyState</CardTitle>
        <EmptyState
          title="Nothing here yet"
          message="When something shows up, it will appear in this space."
          actionLabel="Do something"
          onAction={() => {}}
        />
      </Card>

      <Card>
        <CardTitle>Risk vocabulary</CardTitle>
        {Object.values(RISK_LEVELS).map((level) => (
          <Text key={level.code} style={styles.riskLine}>
            {level.code} · {level.name} — {level.meaning}
          </Text>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  riskLine: { color: colors.ink[700], ...typography.caption, marginTop: spacing.xs },
});
