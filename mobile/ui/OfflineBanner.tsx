import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useTranslation } from "react-i18next";
import { colors, spacing, typography } from "../core/theme";

/**
 * Offline banner.
 *
 * The app is offline-tolerant (queries are cached and persisted), so the
 * banner informs rather than blocks — a stale price or risk card is still
 * better than an empty screen, but the user must know it may be out of date.
 */
export function OfflineBanner() {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOffline(state.isConnected === false);
    });
    return unsubscribe;
  }, []);

  if (!offline) return null;

  return (
    <View style={styles.banner} accessibilityLiveRegion="polite">
      <Text style={[styles.text, typography.captionStrong]}>
        {t("offline.banner")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.warningBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.warning,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.base,
  },
  text: { color: colors.warning, textAlign: "center" },
});

export default OfflineBanner;
