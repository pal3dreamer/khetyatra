# Android test APK

The test build targets `https://agro-full-dlas.vercel.app/api`. This URL is
embedded at bundle time; installing the APK does not require Metro or the
developer computer to be on the same network.

## Local build

From `mobile/`, generate native Android sources:

```bash
EXPO_PUBLIC_API_URL=https://agro-full-dlas.vercel.app/api npx expo prebuild --platform android --no-install
```

From `mobile/android/`, using Java 21 and an installed Android SDK:

```bash
EXPO_PUBLIC_API_URL=https://agro-full-dlas.vercel.app/api ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a
```

The expected output is `mobile/android/app/build/outputs/apk/release/app-release.apk`.
This ARM64 build targets modern physical Android phones. The generated Expo
project uses its development signing key for the release variant; this is a
sideloadable test artifact, not a Play Store release. Store releases require
managed production signing credentials.

The EAS `preview` profile also embeds the supplied API URL and requests APK
output. Using EAS requires an authenticated Expo account and project setup.

## Deployment compatibility

Read-only checks on 2026-11-15 found:

- `/api/ping` reports online and database connected.
- `/api/farms?limit=1` returns listings, but returns all 24 rather than the
  requested page size.
- `/api/jobs/status` returns 404.
- Empty, unauthenticated POST requests to `/api/auth/refresh`,
  `/api/uploads/photos` and `/api/devices` also return 404. These probes
  do not create sessions, upload images or register devices.
- `/api/farms/apple-blossom-retreat/availability?month=2026-12` returns 400
  asking for `checkIn` and `checkOut`, rather than accepting the mobile
  calendar contract.
- Anonymous `/api/auth/me` and `/api/notifications` return 401.

These responses indicate the deployment does not yet match all mobile backend
changes in this branch. A successful APK build does not establish end-to-end
compatibility. Deploy the mobile backend changes and verify auth/refresh,
calendar, booking/payment, uploads and push on a real device before treating
the app as release-ready.

## Remaining work

Reconciled with the roadmap as of the Phase 6 i18n/error pass:

**Done since the first build:**
- APK built locally (`assembleRelease`, arm64-v8a, 41 MB) and installed on
  the Pixel 8; cold launch verified (`am start -W` → 984 ms).
- Offline screen (F9) finalized: cached farm-host emergency contact,
  last-updated timestamps, app version, translated offline banner.
- Full i18n extraction: every user-facing string goes through `t()` (screens,
  consoles, toasts, auth, shared `ui/` components); en/hi parity and static
  key resolution are guarded by `mobile/__tests__/i18n.test.ts`; Hindi risk
  vocabulary reviewed (भूस्खलन, अचानक बाढ़, चक्रवात, अत्यधिक ताप …).
- `humanError` adopted on every catch/error-display site: offline and
  timeout failures are localized, server messages stay verbatim.
- Performance measured: JS bundle 5.13 MB raw / **2.17 MB gz** (budget
  ≤ 6 MB gz); cold start 984 ms on Pixel 8 (budget ≤ 2.5 s). Low-end device
  measurement still pending.
- Code-level accessibility audit: `allowFontScaling` never disabled, shared
  components carry roles/labels/live-regions, every list has
  loading/empty/error states, lists are text-only (no per-row images).

**Before an Android beta:**
1. Reconnect the phone over USB and run the Maestro flows
   (`auth`/`report`/`host`/`admin`) plus the device procedures in
   `mobile/e2e/PUSH_TEST_CHECKLIST.md` (push → deep link → I'm Safe, badge
   sync, host creates farm, admin moderates on device, offline
   restart/airplane-mode check).
2. Redeploy the backend from `feat/mobile-phase1-backend` to Vercel — the
   live deployment is stale (404 on `/auth/refresh`, `/uploads/photos`,
   `/devices`, `/jobs/status`; availability still expects `checkIn`/`checkOut`).
3. On-device TalkBack + 200 % font-scale pass; resolve anything found.

**Before store release:**
- Sentry RN with source maps (needs a DSN), crash-free baseline.
- Store assets: icons, per-class screenshots, EN+HI description, privacy
  labels (camera/location/notifications with rationales), DPDP consent and
  privacy-policy page hosted on web.
- EAS production AAB/IPA with release signing, Play internal track +
  TestFlight, release automation (`main` → tag → `eas submit`), OTA policy.
- Device matrix: low-end Android + iOS; cold start/bundle re-measured there.
- Optional native add: `expo-haptics` (requires another ~28 min rebuild).

Planning estimate: 1–2 weeks to a solid Android beta (dominated by device
testing and coordinating the backend redeploy) and 2–3 weeks to store
readiness (dominated by store assets, privacy/legal content and EAS
credentials). These estimates are not a guarantee or a measured completion
percentage.
