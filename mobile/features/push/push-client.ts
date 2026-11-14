import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";

import { apiPost, apiDelete } from "@/core/api";
import { DEVICE_PLATFORM } from "@/core/config";
import { useAuthStore } from "@/core/auth-store";

/**
 * Push client (CS-C).
 *
 * Owns the whole token lifecycle:
 *   permission → register with the server → (re)register on every launch
 *   → unregister on sign-out
 *
 * The server never pushes to a token it has not seen, and a token the server
 * has rejected (DeviceNotRegistered) is deleted there — so the client only
 * has to make sure it registers after every sign-in.
 */

const CHANNEL_ID = "khetyatra-alerts";

/** The category that carries the "I'm Safe" action button on alert pushes (F6.4). */
export const SAFETY_CATEGORY = "safety-alert";
export const IM_SAFE_ACTION = "IM_SAFE";

/** Configure the OS notification behaviour once, at startup. */
export const configurePushHandler = (): void => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
};

/**
 * Register the action buttons the system renders on a notification.
 *
 * The safety category gives every alert push an "I'm Safe" button that the
 * user can press without opening the app; the tap then arrives as
 * `IM_SAFE_ACTION` instead of a plain tap.
 */
export const ensureNotificationCategories = async (): Promise<void> => {
  try {
    await Notifications.setNotificationCategoryAsync(SAFETY_CATEGORY, [
      { identifier: IM_SAFE_ACTION, buttonTitle: "I'm Safe" },
    ]);
  } catch (err) {
    console.warn("[push] could not register notification categories:", err);
  }
};

/** Create the Android channel that carries the alerts (required on API 26+). */
export const ensureAndroidChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Hazard alerts",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#027A48",
    sound: "default",
  });
};

export interface PushPermissionState {
  granted: boolean;
  canAskAgain: boolean;
}

/** The current notification-permission state without prompting. */
export const getPushPermissionState = async (): Promise<PushPermissionState> => {
  const existing = await Notifications.getPermissionsAsync();
  return { granted: existing.granted, canAskAgain: existing.canAskAgain };
};

/**
 * Ask for permission — but only when the user has a reason to say yes.
 * The priming happens contextually (after a first hold, or on the Alerts
 * screen), never at onboarding (docs/mobile/03 F6).
 */
export const requestPushPermission = async (): Promise<PushPermissionState> => {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return { granted: true, canAskAgain: false };
  if (!existing.canAskAgain) return { granted: false, canAskAgain: false };

  const asked = await Notifications.requestPermissionsAsync();
  return { granted: asked.granted, canAskAgain: asked.canAskAgain };
};

/** The Expo push token for this device, or null when it is not available. */
export const getPushToken = async (): Promise<string | null> => {
  if (!Device.isDevice) {
    // Expo push tokens are not issued to simulators.
    return null;
  }
  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId ??
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
    const token = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    return token.data || null;
  } catch (err) {
    console.warn("[push] could not obtain an Expo push token:", err);
    return null;
  }
};

/** Register this device's token with the backend (POST /devices). */
export const registerDevice = async (): Promise<string | null> => {
  const token = await getPushToken();
  if (!token) return null;
  await apiPost("/devices", {
    push_token: token,
    platform: DEVICE_PLATFORM,
    app_version: Constants.expoConfig?.version,
  });
  return token;
};

/** Remove the token from the backend (DELETE /devices/:push_token). */
export const unregisterDevice = async (pushToken: string): Promise<void> => {
  try {
    await apiDelete(`/devices/${encodeURIComponent(pushToken)}`);
  } catch {
    // Best effort: the server also drops DeviceNotRegistered tokens.
  }
};

/**
 * Register on every launch while signed in — the token can change after a
 * reinstall, and a token the server has never seen gets no pushes.
 */
export const syncDeviceRegistration = async (): Promise<void> => {
  const signedIn = useAuthStore.getState().accessToken;
  if (!signedIn) return;
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return; // no permission yet — no token to register
  try {
    await registerDevice();
  } catch (err) {
    console.warn("[push] device registration failed:", err);
  }
};

/** The notification's data payload, typed to the contract in docs/mobile/01 §4.2. */
export interface PushData {
  kind?: "alert" | "booking" | "report" | "system";
  notification_id?: number;
  severity?: string;
  deep_link?: string;
}

/** A notification received while the app is in the foreground. */
export interface ReceivedNotification {
  data: PushData;
  title?: string;
  body?: string;
}

/** Subscribe to a foreground notification (the banner + toast path). */
export const onNotificationReceived = (
  handler: (received: ReceivedNotification) => void
): (() => void) => {
  const subscription = Notifications.addNotificationReceivedListener((notification) => {
    handler({
      data: (notification.request.content.data ?? {}) as PushData,
      title: notification.request.content.title ?? undefined,
      body: notification.request.content.body ?? undefined,
    });
  });
  return () => subscription.remove();
};

/** A notification the user interacted with, and how. */
export interface OpenedNotification {
  data: PushData;
  /** `DEFAULT_ACTION_IDENTIFIER` on a plain tap; `IM_SAFE_ACTION` on the action button. */
  actionIdentifier: string;
}

/** Subscribe to a notification the user tapped or acted on (the deep-link path). */
export const onNotificationOpened = (
  handler: (opened: OpenedNotification) => void
): (() => void) => {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    handler({
      data: (response.notification.request.content.data ?? {}) as PushData,
      actionIdentifier: response.actionIdentifier,
    });
  });
  return () => subscription.remove();
};

/** The badge count on the app icon. */
export const setBadgeCount = async (count: number): Promise<void> => {
  try {
    await Notifications.setBadgeCountAsync(count);
  } catch {
    // Not supported on every platform — never let a badge failure break a screen.
  }
};
