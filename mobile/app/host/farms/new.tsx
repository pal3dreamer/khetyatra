import React, { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import * as Location from "expo-location";

import { FarmForm } from "@/features/host/components/FarmForm";
import {
  EMPTY_DRAFT,
  draftToPayload,
  validateFarmStep,
  type FarmDraft,
  type FarmStep,
  type FieldErrors,
} from "@/features/host/farmForm";
import { hostService } from "@/features/host/service";
import { Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { ApiError } from "@/core/api";
import { colors } from "@/core/theme";

/**
 * Create a farmstay (F7).
 *
 * Four validated sections; the server accepts a draft with no GPS pin and
 * falls back to the static-geo centroid for the chosen district, so a host
 * without a fix still gets a correct map position (CFD host flow).
 */
export default function NewFarmScreen() {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState<FarmStep>(1);
  const [draft, setDraft] = useState<FarmDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [gpsState, setGpsState] = useState<"idle" | "locating" | "locked" | "unavailable">("idle");

  const onChange = useCallback((patch: Partial<FarmDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors({});
  }, []);

  const onUseGps = useCallback(async () => {
    setGpsState("locating");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setGpsState("unavailable");
        toast.error("Location permission is needed for a GPS pin — the district centre works too.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setDraft((current) => ({
        ...current,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }));
      setGpsState("locked");
    } catch {
      setGpsState("unavailable");
      toast.error("Could not get a GPS fix — the district centre will be used instead.");
    }
  }, [toast]);

  const goNext = useCallback(() => {
    const found = validateFarmStep(step, draft);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(4, s + 1) as FarmStep);
  }, [step, draft]);

  const goBack = useCallback(() => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1) as FarmStep);
  }, []);

  const onSubmit = useCallback(async () => {
    const found = validateFarmStep(4, draft);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    // Re-check every section — a draft can be edited across steps.
    for (const section of [1, 2, 3] as FarmStep[]) {
      const sectionErrors = validateFarmStep(section, draft);
      if (Object.keys(sectionErrors).length > 0) {
        setErrors(sectionErrors);
        setStep(section);
        return;
      }
    }

    setSubmitting(true);
    try {
      const farm = await hostService.createFarm(draftToPayload(draft));
      const slug = (farm as any)?.slug;
      toast.success("Farmstay created — it is live in Explore.");
      router.replace(slug ? `/farm/${slug}` : "/");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create the farmstay.");
    } finally {
      setSubmitting(false);
    }
  }, [draft, router, toast]);

  return (
    <Screen title="New farmstay" scroll={false}>
      <View style={styles.wrap}>
        <FarmForm
          step={step}
          draft={draft}
          errors={errors}
          submitting={submitting}
          gpsState={gpsState}
          onChange={onChange}
          onUseGps={onUseGps}
          onBack={goBack}
          onNext={goNext}
          onSubmit={onSubmit}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.ink[50] },
});
