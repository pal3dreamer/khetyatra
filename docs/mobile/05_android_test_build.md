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

Phases 1–4 have implementation and automated checks in place, with device
gates still pending. Phase 5 host/admin/settings screens and RTL tests are
implemented; its Maestro flows are written but have not been run on a device.
The roadmap checkboxes have not yet been reconciled with that implementation.

Before an Android beta:

1. Finish native compilation and verify installation and cold launch.
2. Deploy the backend changes required by the mobile contracts.
3. Run real-device auth, booking/Razorpay test-mode payment, push actions,
   camera upload, host creation, moderation and offline checks.
4. Resolve issues found by these checks and audit error/loading states.

Before store release, Phase 6 still includes complete Hindi string extraction
and safety vocabulary review, offline emergency information polish,
performance measurements, accessibility testing, crash reporting, production
signing, privacy/consent content, store assets, release automation and the
Android/iOS device matrix. The current language picker and Hindi bundle do
not constitute complete Hindi coverage across all screens.

Planning estimate: 1–2 weeks for a solid Android beta and 2–3 weeks for store
readiness, depending on integration findings and access to device/store
credentials. These estimates are not a guarantee or a measured completion
percentage.
