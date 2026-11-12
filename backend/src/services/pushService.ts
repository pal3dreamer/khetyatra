import { Expo, ExpoPushMessage, ExpoPushTicket } from "expo-server-sdk";
import { ENV } from "../config/env.js";
import { supabase, isLiveSupabaseConfigured } from "../config/supabase.js";

// Expo push service works tokenless with lower rate limits; EXPO_ACCESS_TOKEN
// (docs/mobile/01 §4.3) raises production quotas. No FCM/APNs keys needed (D8).
const expo = new Expo({ accessToken: ENV.EXPO_ACCESS_TOKEN || undefined });

export interface PushPayload {
  title: string;
  body: string;
  /** Mirrors the data contract in docs/mobile/01 §4.2: {kind, notification_id, severity, deep_link} */
  data?: Record<string, unknown>;
}

export interface PushSendResult {
  /** True when nothing was attempted (mock DB mode, no users, no devices, read error). */
  skipped: boolean;
  sent: number;
  failed: number;
  /** Tokens Expo rejected as DeviceNotRegistered (already deleted from user_devices). */
  invalidTokens: string[];
}

const isUrgent = (payload: PushPayload): boolean => {
  const severity = String(payload.data?.severity ?? "").toLowerCase();
  return payload.data?.kind === "alert" || severity === "warning" || severity === "emergency";
};

/** Filter unregistered-format tokens and shape Expo messages. Exported for tests. */
export const buildPushMessages = (tokens: string[], payload: PushPayload): ExpoPushMessage[] => {
  const priority: "default" | "high" = isUrgent(payload) ? "high" : "default";
  return tokens
    .filter((token) => Expo.isExpoPushToken(token))
    .map((to) => ({
      to,
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
      sound: "default",
      priority,
    }));
};

const bestEffortStatusUpdate = async (
  opts: { notificationId?: number; alertDeliveryId?: number },
  status: "sent" | "failed",
  providerMessageId: string | null
): Promise<void> => {
  try {
    if (opts.notificationId != null) {
      await supabase
        .from("notification_log")
        .update({ status, provider_message_id: providerMessageId })
        .eq("id", opts.notificationId);
    }
    if (opts.alertDeliveryId != null) {
      await supabase
        .from("alert_deliveries")
        .update({ status, provider_message_id: providerMessageId })
        .eq("id", opts.alertDeliveryId);
    }
  } catch (err) {
    // Delivery status is telemetry — never let it break the caller.
    console.error("[push] failed to record delivery status:", err);
  }
};

/**
 * Fan out an Expo push to one or many users' registered devices (CS-C).
 *
 * - Chunks messages per Expo limits (100/chunk) — `chunkPushNotifications` does this.
 * - DeviceNotRegistered tickets delete the stale `user_devices` row.
 * - Writes real status (`sent` | `failed`) + Expo ticket ids back onto
 *   `notification_log` / `alert_deliveries` when ids are supplied.
 * - No-op (skipped) in mock DB mode so tests and local dev never hit the network.
 */
export const sendPush = async (
  userIdOrIds: number | number[],
  payload: PushPayload,
  opts?: { notificationId?: number; alertDeliveryId?: number }
): Promise<PushSendResult> => {
  const empty: PushSendResult = { skipped: true, sent: 0, failed: 0, invalidTokens: [] };
  const userIds = [
    ...new Set((Array.isArray(userIdOrIds) ? userIdOrIds : [userIdOrIds]).filter((id) => Number.isFinite(id))),
  ];
  if (!isLiveSupabaseConfigured() || userIds.length === 0) return empty;

  const { data: devices, error } = await supabase
    .from("user_devices")
    .select("user_id, push_token")
    .in("user_id", userIds);
  if (error) {
    console.error("[push] device lookup failed:", error.message);
    return empty;
  }

  const tokens = [...new Set((devices ?? []).map((d: { push_token: string }) => d.push_token))];
  const messages = buildPushMessages(tokens, payload);
  if (messages.length === 0) {
    return { ...empty, invalidTokens: tokens.filter((t) => !Expo.isExpoPushToken(t)) };
  }

  let sent = 0;
  let failed = 0;
  const invalidTokens: string[] = [];
  const ticketIds: string[] = [];

  // Expo caps chunks at 100 messages / payload size; send each sequentially to
  // stay under rate limits.
  for (const chunk of expo.chunkPushNotifications(messages)) {
    let tickets: ExpoPushTicket[];
    try {
      tickets = await expo.sendPushNotificationsAsync(chunk);
    } catch (err) {
      // Transport-level failure (rate limit, network) — count the chunk as failed.
      console.error("[push] Expo send failed:", err);
      failed += chunk.length;
      continue;
    }

    tickets.forEach((ticket, index) => {
      const token = typeof chunk[index]?.to === "string" ? (chunk[index].to as string) : "";
      if (ticket.status === "ok") {
        sent++;
        if (ticket.id) ticketIds.push(ticket.id);
        return;
      }
      failed++;
      const code = (ticket.details as { error?: string } | undefined)?.error;
      if (code === "DeviceNotRegistered") {
        // Stale token (app uninstalled / reinstalled) — drop it so we stop sending.
        invalidTokens.push(token);
      } else {
        console.warn(`[push] ticket rejected (${code}) for token=${token}`);
      }
    });
  }

  if (invalidTokens.length > 0) {
    const { error: delError } = await supabase
      .from("user_devices")
      .delete()
      .in("user_id", userIds)
      .in("push_token", invalidTokens);
    if (delError) console.error("[push] stale token cleanup failed:", delError.message);
  }

  if (sent + failed > 0 && opts) {
    await bestEffortStatusUpdate(
      opts,
      sent > 0 ? "sent" : "failed",
      ticketIds.length > 0 ? ticketIds.join(",") : null
    );
  }

  return { skipped: false, sent, failed, invalidTokens };
};
