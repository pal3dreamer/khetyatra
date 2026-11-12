# 02 — Mobile App Architecture

**Status:** Draft · **Decisions applied:** D1 (Expo/RN), D2 (super-app), D3 (workspaces), D4 (Query+Zustand), D6 (Khetyatra), D8 (Expo push), D9 (Razorpay RN), D10 (i18n), D14 (risk-card rules)

---

## 1. Stack

| Concern | Choice | Why |
|---|---|---|
| Runtime | **Expo SDK (latest stable at scaffold time, ≥54)** + TypeScript strict | D1. Managed workflow + `expo-dev-client` (needed for Razorpay native module) |
| Navigation | **Expo Router** (file-based, typed routes) | Declarative deep links (`khetyatra://`), route guards via layout redirects, closest mental model to the web app's App Router |
| Server state | **TanStack Query v5** + `@tanstack/react-query-persist-client` + AsyncStorage | D4. Caching, 30s polling, offline cache of alerts/farms, mutation reuse for hold/reschedule/report |
| Client state | **Zustand** (+ `persist` for non-secret session data) | D4. Auth session, tab state, onboarding flags |
| Secrets | **expo-secure-store** | Keychain/Keystore; access JWT + refresh token. Never AsyncStorage |
| Forms | **react-hook-form + zod** | Shared zod schemas from `@khetyatra/shared` validate identically on web later |
| HTTP | `fetch` wrapper in `src/api/client.ts` (no axios) | Matches web's `src/lib/api.ts` envelope handling; adds refresh rotation + timeout |
| Payments | **react-native-razorpay** (D9) | Official SDK; server contract unchanged |
| Push | **expo-notifications** (D8) | Expo push service → FCM/APNs |
| Camera | **expo-camera** (capture-only mode) | Spec `05`: in-app camera only, no gallery |
| Location | **expo-location** | Report GPS + "near me" search + host farm pin |
| Images | **expo-image** + **expo-image-manipulator** | Cache + client-side compression mirroring web's ≤1200px / JPEG 0.82 pipeline |
| Toasts | **sonner-native** | Mirrors web's `toast-context` API (`toast.success/error/info`) |
| i18n | **react-i18next** + `i18n-js`-free setup; `en` + `hi` bundles | D10 |
| Lint/format | ESLint (typescript-eslint, react-hooks, react-native) + Prettier | Conventions §7 of master plan |
| Test | **Jest + @testing-library/react-native**; **Maestro** for E2E | Maestro > Detox for solo velocity: YAML flows, no flaky native builds |
| Build/ship | **EAS Build + EAS Submit** (`eas.json`: development/preview/production) | Store artifacts, over-the-air updates (`eas update`) for hotfixes |
| Errors | `ErrorBoundary` per route group + Sentry RN in Phase 6 | Observability before launch |

**Rejected:** Flutter (D1), Redux (D4), axios (nothing it buys us), Detox (heavier than Maestro for one engineer), Expo Go as the only dev environment (Razorpay needs a dev client).

## 2. Repo layout (D3)

```
Agro-full/
├── backend/            # unchanged layout, standalone lockfile (D5)
├── frontend/           # FROZEN during Phases 1–4 (D7)
├── shared/             # NEW — @khetyatra/shared (npm workspace)
│   ├── package.json    # name: @khetyatra/shared, type: module
│   └── src/
│       ├── types.ts            # port of frontend/src/lib/types.ts (259 ln)
│       ├── pricing.ts          # quote(), formatINR(), nightsBetween() + pricing.check.ts port
│       ├── risk.ts             # HAZARD_META, LEVEL_STYLES[0..3] + level -1 "Insufficient data", SAFETY map
│       ├── locations.ts        # port of frontend/src/lib/data/locations.ts (4 states → districts → subdistricts)
│       ├── schemas.ts          # zod: login, register, booking hold, report, warning, capacity
│       └── normalizers.ts      # normalizeFarm/Booking/Warning/Report/Notification (from api.ts)
├── mobile/             # NEW — Expo app "khetyatra"
├── docs/mobile/        # this document set
├── package.json        # NEW — { "private": true, "workspaces": ["shared", "mobile"] }
├── docker-compose.yml  # untouched
└── README.md           # gains a "Mobile Application" section
```

`backend/` and `frontend/` are **not** workspace members — their `npm ci` flows inside Docker/Vercel stay byte-identical.

`shared/` has zero runtime deps (pure TS + zod as peer/dep) so it runs in Node (tests), Next, and Hermes/RN without friction.

## 3. Mobile folder structure (Expo Router)

```
mobile/
├── app.config.ts               # bundleId com.khetyatra.app, scheme "khetyatra", permissions strings, icons/splash
├── eas.json                    # development | preview | production profiles
├── app/
│   ├── _layout.tsx             # providers: QueryClient(persist), AuthStore, I18n, Toast, NotificationHandler, ErrorBoundary
│   ├── index.tsx               # router hub → redirect to (tabs) or onboarding
│   ├── (onboarding)/           # first-run: language → permissions primer (2 screens, skippable)
│   ├── (auth)/
│   │   ├── login.tsx           # role hint via ?role=, redirect support
│   │   ├── register.tsx        # guest | host tabs (mirrors web auth-card)
│   │   ├── verify.tsx          # "check your email" + resend + manual continue
│   │   ├── forgot-password.tsx / reset-password.tsx
│   │   └── _layout.tsx         # redirect-if-authed
│   ├── (tabs)/
│   │   ├── _layout.tsx         # role-aware tab bar (guest 5 tabs, +host, +admin)
│   │   ├── index.tsx           # Explore: search + filters + farm list
│   │   ├── alerts.tsx          # Warnings feed + live hazard pulse
│   │   ├── trips.tsx           # Bookings (upcoming/past) — "My trips"
│   │   ├── notifications.tsx   # Notification center (badge = unread-count)
│   │   └── profile.tsx         # Profile, settings, language, devices, logout
│   ├── farm/
│   │   ├── [slug]/index.tsx    # gallery + RiskCard + amenities + availability CTA
│   │   ├── [slug]/dates.tsx    # month calendar (CS-E) + guests → hold (15-min countdown)
│   │   └── [slug]/host.tsx     # host contact card
│   ├── checkout/[holdId].tsx   # order summary (server quote), cab add-on, pay
│   ├── booking/[id].tsx        # status, escrow badge, reschedule modal, I'm Safe, receipts
│   ├── report/
│   │   ├── index.tsx           # intro + permission primer
│   │   └── camera.tsx          # capture → GPS attach → details → submit → score screen
│   ├── alerts/
│   │   ├── warning/[code].tsx  # warning detail (source, time, radius, disclaimer)
│   │   └── live.tsx            # live hazard dashboard (poll 30s)
│   ├── offline.tsx             # cached last alerts + emergency numbers (112, host contact)
│   ├── host/
│   │   ├── index.tsx           # KPI dashboard + tabs (farms / bookings / escrow read-only)
│   │   ├── farms/new.tsx       # create-farm form (cascading geo, GPS pin, amenities, preview)
│   │   ├── farms/[slug]/edit.tsx  # seat capacity
│   │   └── warnings/new.tsx    # manual broadcast (severity, radius slider 2–35km, duration)
│   ├── admin/
│   │   ├── index.tsx           # console: bookings, refunds, warnings, moderation, source health
│   │   └── reports/[id].tsx    # photo + signal breakdown → confirm/reject/request-info
│   └── settings/
│       ├── profile.tsx         # PATCH /auth/me
│       └── security.tsx        # change password (forgot flow), active devices, logout-all
├── src/
│   ├── api/
│   │   ├── client.ts           # fetch + envelope + refresh rotation + timeout + offline detection
│   │   ├── hooks/              # useFarms, useFarm, useRisk, useBookings, useHold, usePayments, … (one file per domain)
│   │   └── keys.ts             # query-key factory (single source for invalidation)
│   ├── components/
│   │   ├── ui/                 # Button, Card, Field(Input/Select/Textarea), SafetyBadge, Chip, EmptyState, Skeleton, Screen
│   │   ├── farm/               # FarmCard, RiskCard, AmenityGrid, Gallery, AvailabilityCalendar
│   │   ├── booking/            # HoldCountdown, OrderSummary, RescheduleSheet, StatusChip
│   │   ├── report/             # CaptureFrame, GpsRow, ScoreResult
│   │   └── layout/             # TabBar, ScreenHeader, OfflineBanner, DisclaimerFooter
│   ├── core/
│   │   ├── auth-store.ts       # Zustand: user, tokens(SecureStore), role helpers, hydrate()
│   │   ├── query-client.ts     # QueryClient + persister (selective: alerts, notifications, farm detail)
│   │   ├── notifications.ts    # expo-notifications: handler, categories ("I'm Safe" action), permission priming
│   │   ├── deep-links.ts       # linking config + route parsing
│   │   ├── i18n/               # i18n.ts, locales/en.ts, locales/hi.ts
│   │   └── theme.ts            # design tokens (§5) + spacing/radius/typography scale
│   └── lib/                    # re-exports from @khetyatra/shared (so imports read `@/lib/pricing`)
├── __tests__/                  # jest: pricing, risk mapping, normalizers, client refresh logic
├── e2e/                        # Maestro: guest-booking.flow.yaml, report.flow.yaml, auth.flow.yaml
└── package.json
```

## 4. Navigation & guards

- Auth state drives layout redirects in `app/(auth)/_layout.tsx` and `app/(tabs)/_layout.tsx` (Expo Router pattern: `useAuthStore` → `<Redirect>`), replacing the web's `AuthGuard` client checks.
- **Role → tabs** (D2):

```
guest:  Explore | Alerts | Trips | Notifications | Profile
host:   … + Host tab (inserted before Profile when user_type in {host, admin})
admin:  … + Admin tab (user_type === 'admin')
```

- Deep links (D6/D8): scheme `khetyatra://` + universal/app links on `https://khetyatra.app/**`.
  Typed mapping in `core/deep-links.ts`: `khetyatra://alerts/warnings/<id-or-code>`, `khetyatra://booking/<id-or-code>`, `khetyatra://auth/verify?token=…`, `khetyatra://farm/<slug>`.
  The parser must accept both the numeric id and the human code (`W-…` / `BC-…`): push notifications carry the numeric id (doc 01 §10.1 amendment 6) while web links use the code.
- Push taps route through the same parser (notification `data.deep_link`, doc 01 §4.2).

## 5. Design system (ported from web tokens)

Source: `frontend/src/app/globals.css` `@theme` block → `src/core/theme.ts`:

| Token | Value | Use |
|---|---|---|
| `brand.700` (primary) | `#166534` | Primary buttons, links, active tab |
| `brand.50–900` | green scale | Surfaces/accents (port full scale) |
| `canvas` | `#f7f7f5` | Screen background |
| `surface` | `#ffffff` | Cards, sheets |
| `line` | `#e4e4e1` | Borders, dividers |
| `ink` / `inkMuted` / `inkSubtle` | `#171717` / `#525252` / `#737373` | Text hierarchy |
| `safe` / `warn` / `danger` | `#16a34a` / `#f59e0b` / `#dc2626` | Status |
| Razorpay theme | `#1b633e` | Passed to RN checkout |

Risk levels (D14, from web `risk-card.tsx` `LEVEL_STYLES`): Green `#16a34a`, Yellow `#eab308`, Orange `#f97316`, Red `#dc2626`, **Insufficient data `#737373` (grey, level -1)** — always rendered as *colour chip + word + subword*.

Scale: 4pt spacing (xs 4 → 2xl 32), radius 12 cards / 10 inputs / 999 pills, type scale 12/14/16/18/22/28 (system font — matches web's system stack), touch target ≥ 44pt. Components keep web variant names (`primary|outline|ghost|light`, `sm|md|lg`) so design review maps 1:1.

**Rules baked into components:** `RiskCard` and `SafetyBadge` render source + data time + disclaimer by prop contract (can't be omitted); Orange/Red always show the change-date/cancel CTA.

## 6. Data layer

### 6.1 API client (`src/api/client.ts`)

- Base URL: `EXPO_PUBLIC_API_URL` (dev: `http://<lan-ip>:5000/api` for physical devices; staging/prod URLs per environment, doc 04 §5).
- Envelope: resolves `data`, throws typed `ApiError { status, code, message }` on `{success:false}`; maps 401 → silent refresh → single-flight (one refresh promise shared by concurrent requests) → retry once → else `authStore.logout()`.
- Timeout: 15 s `AbortController`; retry: 2× exponential backoff for GETs on network error only (never for POSTs except idempotent ones with `Idempotency-Key` — hold/payment creates reuse the server's existing idempotency where present).
- Offline: NetInfo flags → `OfflineBanner` + Query `networkMode: false` (serve persisted cache).

### 6.2 Query conventions

- Key factory in `keys.ts` (`['farms','list',filters]`, `['farm',slug]`, `['risk',slug,date]`, `['bookings']`, `['notifications']`, `['unread']`…). Invalidation map written next to keys.
- Polling: alerts/live dashboard 30 s (web parity), unread-count 60 s, risk card on focus (`refetchOnWindowFocus`), everything else stale-while-revalidate 60 s.
- Persisted (offline): `notifications` (last 50), `warnings` (active), `farm` detail, `risk` (last fetched per slug/date). Not persisted: payments, holds.

### 6.3 Session (`core/auth-store.ts`)

- `accessToken` + `refreshToken` in **SecureStore**; `user` (profile JSON) in Zustand persist.
- `hydrate()` on app start → `GET /auth/me` (refresh if needed) → route.
- `login/register/refresh/logout` actions; `logout()` also calls `DELETE /devices/:token` best-effort.
- Web-parity helpers: `isHost`, `isAdmin`, `isVerified` (web `auth-context.tsx` logic ported).

## 7. Reuse map (web → shared/mobile)

| Web source | Destination | Notes |
|---|---|---|
| `src/lib/types.ts` (259 ln) | `shared/src/types.ts` | mechanical port |
| `src/lib/pricing.ts` + `pricing.check.ts` | `shared/src/pricing.ts` | keep assert tests; **reconcile 5% vs ₹150+12% discrepancy (master-plan risk #2) here first** |
| `src/lib/api.ts` normalizers (snake→app models, picsum fallbacks) | `shared/src/normalizers.ts` | request layer is *replaced* by `src/api/client.ts` |
| `src/lib/api.ts` request/`api.*` surface | `mobile/src/api/hooks/*` | same endpoint coverage; TanStack hooks |
| `src/lib/auth-context.tsx` parseJwt/role helpers | `core/auth-store.ts` + `shared` jwt decode | SecureStore instead of localStorage/cookie |
| `risk-card.tsx` `HAZARD_META`, `LEVEL_STYLES` | `shared/src/risk.ts` | incl. level -1 handling |
| `safety-badge.tsx` `SAFETY` map | `shared/src/risk.ts` | |
| `src/lib/data/locations.ts`, `STATIC_GEO_REFS`, `getGeoCenter()` | `shared/src/locations.ts` | powers cascading forms |
| `src/lib/toast-context.tsx` API shape | `sonner-native` wrapper `core/toast.ts` | same call sites |
| `report-form.tsx` compress pipeline (1200px, JPEG .82) | `report/camera.tsx` via expo-image-manipulator | |
| `checkout/payment-form.tsx` order→checkout→verify sequence | `checkout/[holdId].tsx` | Razorpay RN instead of checkout.js (D9) |
| `ui/button/card/field/safety-badge` | `mobile/src/components/ui/*` | same variants/props |
| `src/lib/feature-flags.ts` | `shared` flags | `MATRIX_FEATURE_ENABLED=false` stays false on mobile |
| `src/lib/data/farms.ts` offline fixtures (978 ln) | **not ported** | replaced by Query persistence; dev-only mock server instead |

## 8. Push & notifications (client side)

- `expo-notifications`: request permission **in context** (after first booking or first alerts opt-in — never on first launch), not during onboarding.
- Categories/actions: `alert` → buttons **"I'm Safe"** (`POST /safety/alerts/:id/ack` directly from the notification) and **View**; `booking` → View; default tap → `data.deep_link`.
- Foreground: banner + in-app toast; badge = `unread-count` (native tab badge on iOS/Android).
- Token lifecycle: register via `POST /devices` after login + on token refresh; `DELETE` on logout; handle `ExpoPushToken` change (app reinstall) by re-POSTing (upsert is idempotent).

## 9. Permissions matrix (strings are final-ish; localized in Phase 6)

| Permission | When requested | Rationale shown in-app |
|---|---|---|
| Camera | Only when opening Report capture | "Capture photo evidence of a hazard. Photos are verified before any alert is shared." |
| Location (When In Use) | Report submit + Explore "near me" + host farm pin | "Used to verify where a hazard was seen / find farms near you. Never shared publicly." |
| Notifications | Contextual (post-booking / alerts opt-in) | "Get hazard alerts for your bookings and 'I'm Safe' check-ins." |
| Photo library | **Not requested** — spec `05` forbids gallery uploads for Path B | — |

iOS `NSCameraUsageDescription` / `NSLocationWhenInUseUsageDescription` / `NSUserNotificationsUsageDescription` and Android equivalents set in `app.config.ts`.

## 10. Security practices (mobile)

- Tokens only in SecureStore; no tokens/PII in logs or Sentry breadcrumbs.
- Certificate pinning: **post-v1** (documented backlog; corporate-VPN-free consumer app, JWT+HTTPS adequate for v1).
- Screenshot prevention on checkout/payment screens (FLAG_SECURE on Android; iOS best-effort).
- Root/jailbreak detection: post-v1 (Sentry feature).
- DPDP: consent copy on register + camera/location primers + privacy policy link (Phase 6 content).
- Deep-link tokens (verify/reset) consumed once, immediately cleared from URL state.

## 11. Performance budgets (checked in Phase 6)

- Cold start ≤ 2.5 s on a mid-range Android (Moto-class); JS bundle ≤ 6 MB gzipped.
- Farm list first paint ≤ 1.5 s on 3G-ish (cached list renders instantly via persistence).
- No image > 200 KB in lists (expo-image cache + server images are already unoptimized/remote; add `placeholder` blurhash later).
- Risk card renders from cached `hazard_scores` instantly; network refresh is background.

## 12. Testing (mobile)

| Layer | Tool | What |
|---|---|---|
| Unit | Jest | `shared` pricing/risk/normalizers (ported `pricing.check.ts` runs here), `client.ts` refresh rotation, deep-link parser |
| Component | @testing-library/react-native | RiskCard (5 hazards + level -1 + disclaimer), SafetyBadge, HoldCountdown, auth forms validation |
| E2E (smoke) | Maestro | `auth.flow` (register→login), `booking.flow` (search→farm→dates→hold→mock-pay), `report.flow` (camera mock→submit), run on Android emulator in CI; iOS on EAS preview builds manually |
| Contract | backend node:test | already in doc 01; mobile never mocks the envelope shape — tests run against the real dev server in `e2e` where feasible |
