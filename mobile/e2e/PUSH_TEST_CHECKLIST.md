# Push manual test checklist (Phase 4 gate)

Automated coverage stops where the OS takes over: token issuance, the system
tray, action buttons and cold-start routing all need a real device. Run this
checklist against a **physical device** before calling Phase 4 done.

## Setup (once)

1. Backend running with a reachable URL for the device:
   ```bash
   cd backend && npx tsx src/server.ts        # http://localhost:5000/api
   ```
2. A **dev client** build on the device (Expo Go will not work — Razorpay and
   the camera are native modules):
   ```bash
   npm run android          # or: npx expo run:android
   ```
3. An **admin** account for triggering alerts (simulate-alert is admin-only).
4. Optional but recommended for production quotas: `EXPO_ACCESS_TOKEN` set on
   the backend (development pushes work tokenless at lower rate limits).

## 1. Registration lifecycle

| # | Step | Expected |
|---|---|---|
| 1.1 | Sign in as any verified user, grant the notification prompt | Prompt appears only when you reach the Alerts tab or finish a booking — **never** at onboarding |
| 1.2 | Approve | `user_devices` gains a row for your user with an `ExponentPushToken[…]` |
| 1.3 | Force-stop and relaunch the app | Token is re-registered (idempotent — still one row) |
| 1.4 | Sign out | `DELETE /devices/:push_token` removes the row; no pushes arrive after this |

SQL check (Supabase):
```sql
select user_id, push_token, platform, created_at from user_devices order by created_at desc;
```

## 2. Receiving a push

Trigger a TEST alert as admin (note the admin `Authorization` header — the
endpoint rejects anonymous callers with 401):

```bash
curl -s -X POST http://localhost:5000/api/safety/simulate-alert \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -d '{
    "farm_id": 1,
    "event": "Cloudburst Warning",
    "level": "Orange",
    "headline": "TEST: IMD Orange Alert — Chamoli corridor",
    "description": "Push delivery test from the mobile checklist."
  }' | jq
```

| # | App state | Expected |
|---|---|---|
| 2.1 | Foreground | In-app toast + OS banner; app does not navigate away from what you were doing |
| 2.2 | Background (app in recents) | System tray notification with sound; badge increments |
| 2.3 | Killed (swiped away) | Notification still delivered by the OS; badge increments after next launch |
| 2.4 | Device in Doze / battery-saver | Still delivered (Expo uses FCM high priority for `kind: alert`) |

If nothing arrives: check the backend log for `[push] send failed`, confirm the
token row exists, and confirm `notification_log.status` moved to `sent`.

## 3. Tap → deep link (F6.3)

| # | From | Expected |
|---|---|---|
| 3.1 | Tap the notification, app in background | App opens **directly** on the warning detail for that alert |
| 3.2 | Tap after force-stopping the app (cold start) | App boots, waits for session hydration, then lands on the warning detail |
| 3.3 | Cold start while signed out | Login screen with `redirect` back to the warning after signing in |
| 3.4 | Tap a booking notification | Opens the trip detail for that booking |
| 3.5 | Tap a notification whose link is unknown | Lands on the Alerts tab — never a dead screen or a crash |

## 4. "I'm Safe" action button (F6.4)

| # | Step | Expected |
|---|---|---|
| 4.1 | Expand the alert notification in the tray | An **I'm Safe** button is present (safety category) |
| 4.2 | Press it **without** opening the app | App does not open; a confirmation appears if it was in the background; `alert_deliveries.is_safe_acked = true` for your user |
| 4.3 | Open the app afterwards | Unread badge has dropped; the notification is handled |
| 4.4 | Press I'm Safe on the warning detail screen instead | Same acknowledgement, confirmation toast with timestamp |

SQL check:
```sql
select id, recipient_id, is_safe_acked, acked_at from alert_deliveries
 where recipient_id = <your user id> order by id desc limit 5;
```

## 5. Badge & inbox sync

| # | Step | Expected |
|---|---|---|
| 5.1 | Receive 3 pushes, open the Inbox tab | Tab badge = unread count from the server |
| 5.2 | Mark all read, background, reopen | Badge clears and stays cleared after an app restart (server is the source of truth) |
| 5.3 | Read a notification on the web app, reopen mobile | Badge reflects the server count — no local drift |

## 6. iOS (after the Android pass)

1. Build an iOS dev/preview build: `npx eas build --platform ios --profile preview`
2. Repeat sections 1–5. iOS differences: no Android channel step, the action
   button renders in the expanded notification (long-press), badge counts are
   natively supported.
3. `setBadgeCountAsync` is a no-op on Android — the tab badge is the source of
   truth there.
