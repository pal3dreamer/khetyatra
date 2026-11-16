import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { setLanguage, locales, type Locale } from "@/core/i18n";
import { Card, Chip, Screen } from "@/ui";
import { useToast } from "@/ui/Toast";
import { colors, spacing, typography } from "@/core/theme";

/**
 * Language switch (D10).
 *
 * English is the source-of-truth bundle; Hindi ships beside it with the same
 * keys. The choice persists across launches (AsyncStorage) and applies
 * immediately — i18next re-renders every translated string.
 */
const LANGUAGE_OPTIONS: { locale: Locale; label: string; native: string }[] = [
  { locale: "en", label: "English", native: "English" },
  { locale: "hi", label: "Hindi", native: "हिन्दी" },
];

export default function LanguageSettingsScreen() {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const onPick = async (locale: Locale) => {
    if (i18n.language === locale) return;
    await setLanguage(locale);
    // Confirmed in the language that was just chosen.
    toast.success(t(locale === "hi" ? "settings.switchedToHindi" : "settings.switchedToEnglish"));
  };

  return (
    <Screen title={t("settings.language")}>
      <Card>
        <Text style={[styles.title, typography.heading]}>{t("settings.language")}</Text>
        <Text style={styles.muted}>{t("settings.languageHint")}</Text>
        <View style={styles.chips}>
          {LANGUAGE_OPTIONS.map((option) => (
            <Chip
              key={option.locale}
              label={`${option.native} · ${option.label}`}
              selected={i18n.language === option.locale}
              onPress={() => void onPick(option.locale)}
              tone="brand"
              testID={`language-${option.locale}`}
            />
          ))}
        </View>
        <Text style={styles.muted}>{t("settings.languageNote")}</Text>
      </Card>

      {__DEV__ ? (
        <Card>
          <Text style={[styles.title, typography.heading]}>{t("settings.bundleCheck")}</Text>
          <Text style={styles.muted}>
            {t("settings.bundleCheckBody", { count: Object.keys(locales.en).length })}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink[900] },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2, marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.xs },
});
