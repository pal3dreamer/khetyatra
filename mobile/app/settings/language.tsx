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
    toast.success(locale === "hi" ? "भाषा बदल गई — हिन्दी।" : "Language set to English.");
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
        <Text style={styles.muted}>
          English is the authoritative bundle for v1 — Hindi covers the core flows; consoles stay
          in English for now.
        </Text>
      </Card>

      <Card>
        <Text style={[styles.title, typography.heading]}>Bundle check</Text>
        <Text style={styles.muted}>
          Keys: {Object.keys(locales.en).length} sections · en and hi carry the same shape.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink[900] },
  muted: { color: colors.ink[500], ...typography.caption, marginTop: 2, marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.xs },
});
