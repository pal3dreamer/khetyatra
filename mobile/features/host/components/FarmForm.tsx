import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Button, Card, Chip, Field } from "@/ui";
import { colors, radius, spacing, typography } from "@/core/theme";
import "@/core/i18n";
import {
  AMENITIES,
  CATEGORIES,
  type FarmDraft,
  type FarmStep,
  type FieldErrors,
} from "../farmForm";
import { STATES, districtsOf, subDistrictsOf } from "@khetyatra/shared";

/**
 * The create-farm form body (F7).
 *
 * Deliberately a pure, props-driven component: no router, no store, no
 * network. The screen owns state and submission; this owns presentation and
 * per-section layout, which is what makes the validation testable with RTL.
 */

export interface FarmFormProps {
  step: FarmStep;
  draft: FarmDraft;
  errors: FieldErrors;
  submitting?: boolean;
  gpsState?: "idle" | "locating" | "locked" | "unavailable";
  onChange: (patch: Partial<FarmDraft>) => void;
  onUseGps?: () => void;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export function FarmForm({
  step,
  draft,
  errors,
  submitting = false,
  gpsState = "idle",
  onChange,
  onUseGps,
  onBack,
  onNext,
  onSubmit,
}: FarmFormProps) {
  const { t } = useTranslation();
  const districts = draft.state ? districtsOf(draft.state) : [];
  const subs = draft.state && draft.district ? subDistrictsOf(draft.state, draft.district) : [];

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={[styles.stepOverline, typography.overline]}>
        {t(`host.step${step}`)}
      </Text>

      {step === 1 ? (
        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("host.guestFirst")}</Text>
          <Field
            label={t("host.farmstayName")}
            value={draft.title}
            onChangeText={(title) => onChange({ title })}
            error={errors.title}
            placeholder={t("host.namePlaceholder")}
            testID="farm-title"
          />
          <Field
            label={t("host.description")}
            value={draft.description}
            onChangeText={(description) => onChange({ description })}
            error={errors.description}
            placeholder={t("host.descriptionPlaceholder")}
            multiline
            numberOfLines={5}
            testID="farm-description"
          />
          <Text style={[styles.label, typography.captionStrong]}>{t("host.categoryLabel")}</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((category) => (
              <Chip
                key={category}
                label={t(`host.categories.${category}`, { defaultValue: category })}
                selected={draft.category === category}
                onPress={() => onChange({ category })}
                tone="brand"
              />
            ))}
          </View>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("host.whereItIs")}</Text>
          <Text style={[styles.label, typography.captionStrong]}>{t("host.stateLabel")}</Text>
          <View style={styles.chips}>
            {STATES.map((state) => (
              <Chip
                key={state}
                label={state}
                selected={draft.state === state}
                onPress={() => onChange({ state, district: "", subdistrict: "" })}
                tone="brand"
              />
            ))}
          </View>
          {errors.state ? <Text style={styles.error}>{errors.state}</Text> : null}

          <Text style={[styles.label, typography.captionStrong]}>{t("host.districtLabel")}</Text>
          <View style={styles.chips}>
            {districts.map((district) => (
              <Chip
                key={district}
                label={district}
                selected={draft.district === district}
                onPress={() => onChange({ district, subdistrict: "" })}
                tone="brand"
              />
            ))}
          </View>
          {errors.district ? <Text style={styles.error}>{errors.district}</Text> : null}

          <Text style={[styles.label, typography.captionStrong]}>{t("host.subdistrictLabel")}</Text>
          <View style={styles.chips}>
            {subs.map((sub) => (
              <Chip
                key={sub}
                label={sub}
                selected={draft.subdistrict === sub}
                onPress={() => onChange({ subdistrict: draft.subdistrict === sub ? "" : sub })}
                tone="brand"
              />
            ))}
          </View>

          <Card style={styles.gpsCard}>
            <View style={styles.rowBetween}>
              <View style={styles.gpsText}>
                <Text style={[styles.label, typography.captionStrong]}>{t("host.gpsPin")}</Text>
                <Text style={styles.muted}>
                  {gpsState === "locked" ? t("host.gpsPinned") : t("host.gpsNoPin")}
                </Text>
              </View>
              <Button
                label={gpsState === "locked" ? t("host.pinned") : t("host.useMyLocation")}
                variant="secondary"
                onPress={onUseGps}
                disabled={gpsState === "locating" || gpsState === "locked" || !onUseGps}
                loading={gpsState === "locating"}
                testID="farm-use-gps"
              />
            </View>
            {draft.latitude != null && draft.longitude != null ? (
              <Text style={styles.muted}>
                {draft.latitude.toFixed(5)}, {draft.longitude.toFixed(5)}
              </Text>
            ) : null}
          </Card>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <Text style={[styles.sectionTitle, typography.heading]}>{t("host.priceCapacity")}</Text>
          <Field
            label={t("host.nightlyRate")}
            value={draft.nightlyRate}
            onChangeText={(nightlyRate) => onChange({ nightlyRate: nightlyRate.replace(/[^0-9]/g, "") })}
            error={errors.nightlyRate}
            keyboardType="numeric"
            placeholder="1500"
            testID="farm-rate"
          />
          <Text style={[styles.label, typography.captionStrong]}>{t("host.seatsPerNight")}</Text>
          <View style={styles.capacityRow}>
            <Button
              label="−"
              variant="secondary"
              onPress={() => onChange({ maxGuests: Math.max(1, draft.maxGuests - 1) })}
              style={styles.stepButton}
              testID="farm-guests-dec"
            />
            <Text style={[styles.capacityValue, typography.heading]}>{draft.maxGuests}</Text>
            <Button
              label="+"
              variant="secondary"
              onPress={() => onChange({ maxGuests: Math.min(50, draft.maxGuests + 1) })}
              style={styles.stepButton}
              testID="farm-guests-inc"
            />
          </View>
          {errors.maxGuests ? <Text style={styles.error}>{errors.maxGuests}</Text> : null}
          <Text style={styles.muted}>{t("host.seatsNote")}</Text>
        </Card>
      ) : null}

      {step === 4 ? (
        <>
          <Card>
            <Text style={[styles.sectionTitle, typography.heading]}>{t("farm.amenities")}</Text>
            <View style={styles.chips}>
              {AMENITIES.map((amenity) => {
                const selected = draft.amenities.includes(amenity);
                return (
                  <Chip
                    key={amenity}
                    label={t(`host.amenities.${amenity}`, { defaultValue: amenity })}
                    selected={selected}
                    onPress={() =>
                      onChange({
                        amenities: selected
                          ? draft.amenities.filter((a) => a !== amenity)
                          : [...draft.amenities, amenity],
                      })
                    }
                    tone="brand"
                  />
                );
              })}
            </View>
            {errors.amenities ? <Text style={styles.error}>{errors.amenities}</Text> : null}
          </Card>

          <Text style={[styles.label, typography.captionStrong]}>{t("host.livePreview")}</Text>
          <Card style={styles.preview}>
            <View style={styles.rowBetween}>
              <Text style={[styles.previewTitle, typography.heading]} numberOfLines={1}>
                {draft.title.trim() || t("host.previewName")}
              </Text>
              <Text style={[styles.previewRate, typography.bodyStrong]}>
                ₹{Number(draft.nightlyRate || 0).toLocaleString("en-IN")}
                <Text style={styles.previewUnit}> {t("host.perNightSlash")}</Text>
              </Text>
            </View>
            <Text style={styles.muted}>
              {[draft.subdistrict, draft.district, draft.state].filter(Boolean).join(", ") ||
                t("host.locationFallback")}
            </Text>
            <View style={styles.chips}>
              {draft.amenities.slice(0, 4).map((amenity) => (
                <Chip
                  key={amenity}
                  label={t(`host.amenities.${amenity}`, { defaultValue: amenity })}
                />
              ))}
            </View>
            <Text style={styles.muted}>
              {t("host.previewMeta", {
                n: draft.maxGuests,
                category: t(`host.categories.${draft.category}`, { defaultValue: draft.category }),
              })}
            </Text>
          </Card>
        </>
      ) : null}

      <View style={styles.actions}>
        {step > 1 ? (
          <Button label={t("common.back")} variant="ghost" onPress={onBack} style={styles.backButton} />
        ) : null}
        {step < 4 ? (
          <Button label={t("common.continue")} onPress={onNext} fullWidth style={styles.nextButton} testID="farm-next" />
        ) : (
          <Button
            label={t("host.createFarmstay")}
            onPress={onSubmit}
            loading={submitting}
            fullWidth
            testID="farm-submit"
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },
  stepOverline: { color: colors.brand[700] },
  sectionTitle: { color: colors.ink[900], marginBottom: spacing.sm },
  label: { color: colors.ink[700], marginBottom: spacing.xs, marginTop: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.xs },
  error: { color: colors.danger, ...typography.caption, marginBottom: spacing.sm },
  muted: { color: colors.ink[500], ...typography.caption },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  gpsCard: { backgroundColor: colors.ink[50], marginTop: spacing.sm },
  gpsText: { flex: 1, gap: 2 },
  capacityRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.sm },
  stepButton: { paddingHorizontal: spacing.lg },
  capacityValue: { color: colors.ink[900], minWidth: 36, textAlign: "center" },
  preview: { backgroundColor: colors.brand[50], borderColor: colors.brand[200] },
  previewTitle: { color: colors.ink[900], flex: 1 },
  previewRate: { color: colors.brand[800] },
  previewUnit: { color: colors.ink[500], ...typography.caption },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  backButton: { alignSelf: "flex-start" },
  nextButton: {},
});
