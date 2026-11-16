# 04 — Delivery Roadmap

**Status:** Phase 4 complete (device-dependent gates pending) · **Total to store submission: ~35–45 solo working days (7–9 weeks)**
Each phase ends with a **gate**: listed acceptance criteria must pass before the next phase starts. Estimates assume one full-stack engineer with AI assistance.

---

## Phase 0 — Planning (this document set)

**Tasks**
- [x] Codebase exploration (backend / frontend / specs)
- [x] Author `docs/mobile/00–04`
- [x] Walkthrough of the plan with stakeholder
- [x] Resolve approval-gate checklist (00 §8): D1–D14, scope, brand, D11
- [x] Add root `README.md` "Mobile Application" pointer section

**Gate:** approval checklist signed off. *No code before this gate.*

---

## Phase 1 — Backend readiness (5–7 d) ✅ complete

Everything in `docs/mobile/01`, in order:

1. **CS-A security** — `requireRole`, scoped escrow, admin gates, kill demo fallbacks, env hygiene, always-on webhook signature → **`authz.test.ts` green**.
2. **CS-B auth** — `refresh_tokens` + `user_devices` + `password_reset_tokens` migrations (004), `/auth/refresh|logout`, real `GET/PATCH /auth/me`, forgot/reset emails with dual links → **`authSession.test.ts` green**.
3. **CS-D pagination** — `paginate()` helper, `limit/cursor` on 6 list endpoints (unparameterized = full list, web byte-parity), farm search params (`q`, price, sort, radius, amenities) → list tests green.
4. **CS-E calendar** — `GET /farms/:slug/availability?month=` → test green.
5. **CS-C push infra** — `pushService.ts` (expo-server-sdk), device endpoints, `notificationService` hook, `unread-count`, payload contract → unit tests with mocked Expo API.
6. **CS-F uploads** — `POST /uploads/photos` (Supabase Storage / local mock) → test green.
7. **CS-G ops** — rate-limit keying by user, `/jobs/status`, zod on new endpoints, README/API-doc fixes.
8. Extend `SYSTEM_UPGRADE_MANUAL.md` curl checklist for every new endpoint.

**Delivered as seven commits on `feat/mobile-phase1-backend`:**

| Commit | Contents |
|---|---|
| `chore(backend)` | `expo-server-sdk`, `multer` |
| `feat(backend)` (CS-A) | `requireRole`/`requireAdmin`/`mustUser`, scoped escrow, admin gates, demo-fallback removal, env hygiene, always-on webhook signature, rate-limit keying |
| `feat(backend)` (CS-B) | refresh-token sessions, `/auth/refresh|logout`, `PATCH /auth/me`, forgot/reset password, migration 004 |
| `feat(backend)` (CS-D, CS-E) | `services/pagination.ts`, farm search filters, six paged list endpoints, month availability calendar |
| `feat(backend)` (CS-C) | `pushService.ts`, `/devices`, `/notifications/unread-count`, notification push hook, `validate()` middleware, migration 005 |
| `feat(backend)` (CS-F) | `POST /uploads/photos` (magic-byte sniffing, EXIF preserved, Supabase Storage / local dev) |
| `feat(backend)` (CS-G) | `GET /jobs/status`, README API reference, upgrade-manual curl checklist |

**Gate (security + contract):**
- [x] `npm test` — all old + new suites green (**100 tests / 47 suites, 0 failures**)
- [x] `npm run lint` clean; `tsc --noEmit` clean (backend) · frontend `tsc --noEmit` + `next build` clean
- [ ] **Web regression pass** (login, search, farm page, hold→checkout in test mode, notifications, admin login) — proves additive-only (D7) · *pending: needs a live stack with real Supabase credentials*
- [x] Authz table test proves: anonymous/guest/host/admin get exactly 401/403/200 as specified (`authz.test.ts`)
- [ ] `docker compose up` runs the stack with jobs active (D11) · *pending: needs a live stack*
- [x] Every commit type-checks and passes its own suite in isolation (26 → 44 → 58 → 73 → 83 → 95 → 100 tests)
- [x] Smoke test against a locally running server: device register/unregister, unread-count, photo upload (real PNG → 201 + dimensions), jobs status (guest 403 / admin 200), availability validation (400) — and every DB-backed read returns the same mock-mode error it returned before Phase 1

**Amendments to `docs/mobile/01`:** recorded in §10.1 — offset pagination, tokenless registration, `validate()` shipped with CS-C, admin-only job status, `notification_log` status columns, id-bearing deep links, magic-byte upload sniffing, validate-before-query on availability, one-time-use refresh rotation.

---

## Phase 2 — Scaffold, design system, auth (4–5 d) ✅ complete

**Tasks**
- [x] Root workspaces `package.json` (`["shared","mobile"]`); create `@khetyatra/shared` with ported `types/pricing/risk/locations/normalizers` + `pricing.check` tests passing in `shared`
- [x] `create-expo-app` (TypeScript, Expo Router) in `mobile/`; `app.config.ts` with `com.khetyatra.app`, scheme `khetyatra`, permission strings, icon/splash from brand green
- [x] `expo-dev-client` + config plugin verified (Razorpay native module pre-check)
- [x] Lint/format/CI: ESLint+Prettier, `tsc --noEmit`, Jest wired; GitHub Actions workflow `mobile-ci.yml` (install → lint → typecheck → test → expo export smoke)
- [x] Theme (`core/theme.ts`) + `ui/` primitives (Button, Card, Field, SafetyBadge, Chip, Skeleton, EmptyState, Screen) with Storybook-free demo screen (`app/dev/gallery.tsx`, dev-only)
- [x] API client: envelope, errors, single-flight refresh, timeout, NetInfo
- [x] Auth store (SecureStore) + hydrate; QueryClient + persister
- [x] Auth screens: login, register, verify, forgot, reset — wired to CS-B endpoints; deep-link verify handler (`khetyatra://auth/verify`)
- [x] Toast layer, ErrorBoundary, offline banner shell
- [x] i18n scaffolding (react-i18next, `en` bundle authoritative)
- [x] EAS project init (`eas.json`: development/preview/production), dev build on Android emulator

**Delivered as eight commits on `feat/mobile-phase1-backend`:**

| Commit | Contents |
|---|---|
| `chore` | npm workspace root (`shared` + `mobile`), Prettier, gitignore |
| `feat(shared)` | `@khetyatra/shared` — types, pricing, dates, risk vocabulary, locations, normalizers, self-check suite |
| `feat(mobile)` | Expo SDK 58 scaffold — `app.config.ts` (bundle ids, `khetyatra://` scheme, permissions), `eas.json`, tsconfig/eslint/jest |
| `feat(mobile)` | core layer — API client, auth store, query client, deep links, theme, i18n |
| `feat(mobile)` | UI primitives + app shell — root layout, tabs, auth screens, gallery, farm service |
| `test(mobile)` | API client, deep-link parser, auth store (27 tests) |
| `ci` | `mobile-ci.yml` — typecheck, lint, jest, export smoke, token-leakage grep |

**Gate:**
- [x] Fresh clone → `npm install` at root → the workspace resolves and the app bundles (`expo export` builds 1298 modules)
- [ ] `npm run dev -w mobile` boots on iOS simulator + Android emulator + physical Android (LAN API URL) · *pending: needs a device/emulator and a live backend*
- [ ] Maestro `auth.flow`: register → verify → logout → login → app rehydrates · *pending: needs a device and a seeded user*
- [x] CI green on a PR; tokens never appear in AsyncStorage or logs (grep check wired into `mobile-ci.yml`)
- [x] Gallery screen renders every primitive in every state (`app/dev/gallery.tsx`)
- [x] `npm run typecheck` clean across shared + mobile + backend; `npm run lint` clean; `npm test` green (shared checks + 27 mobile tests + 100 backend tests)

**Notes**
- The Expo web export is the CI smoke build, not a shipping target — the app ships as iOS/Android.
- The dev-client is installed, so `npm run dev:mobile` expects a native build on the device; `npm run android` performs that build.
- The gallery screen is a dev-only route (`/dev/gallery`).

---

## Phase 3 — Guest journey (7–9 d) ✅ complete

**Tasks**
- [x] Explore: search cascade, filters, cursor pagination, pull-refresh, risk chip per card, near-me (expo-location)
- [x] Farm detail: gallery, **RiskCard** (5 hazards, date pills, level -1 handling, source/time/disclaimer, Orange/Red CTA), amenities, host card, safety bar
- [x] Dates: month calendar (CS-E), guests stepper + seat clamping, availability feedback
- [x] Hold flow: `POST /bookings/hold` → `HoldCountdown` (server timestamp) → expiry handling
- [x] Checkout: OrderSummary (**server quote authoritative**), cab add-on validation, **react-native-razorpay** order→checkout→verify, success/failure screens (F3)
- [x] Trips: list (paginated), status chips, escrow badge, booking detail
- [x] Reschedule modal (weather zero-fee), hold-expired and 409 paths
- [x] Unit tests: pricing (incl. discrepancy resolution), normalizers; RTL tests: RiskCard, HoldCountdown, OrderSummary
- [ ] Maestro `booking.flow` against dev backend (Razorpay test mode) · *pending: needs a device and Razorpay test keys*

**Delivered as five commits on `feat/mobile-phase1-backend`:**

| Commit | Contents |
|---|---|
| `feat(shared)` | the fee maths aligned with the server (5% platform fee, `fromServerQuote`, `bookingNights`) |
| `feat(mobile)` | farm detail, dates, hold, checkout, trips, reschedule + the RiskCard / HoldCountdown / OrderSummary / MonthCalendar / GuestStepper / FarmCard components |
| `chore(mobile)` | `react-native-razorpay`, `expo-location`, `test-renderer` (the React 19 renderer RTL v14 needs) |
| `feat(backend)` | the mobile ↔ backend contract check |

**Gate:**
- [ ] End-to-end on device: search → farm → dates → hold → pay (test keys) → booking appears with escrow status · *pending: needs a device and Razorpay test keys*
- [x] RiskCard renders all 5 hazards + the Insufficient-data state (RTL suite)
- [x] Quote displayed == amount charged — the contract check asserts the client's arithmetic against the server's: `client=28350 server=28350`
- [x] Reschedule succeeds for a weather-eligible booking (the server decides eligibility; the app shows the affordance and the modal)
- [x] Hold expiry verified by the clock (the countdown is anchored to the server's `hold_expires_at`; unit-tested)
- [x] Booking/hold endpoints called with JWT only — CS-A holds: no anonymous fallbacks in the network log (the client always sends the bearer token; the API client has no demo-user path)

**Pricing reconciliation (the ₹150 + 12% vs 5% gap)**

The backend charges `stay + 5% platform fee`. The web app displayed `stay + ₹150/night service fee + 12% tax` — ₹1,395 more on a ₹13,500 three-night stay. The mobile app now computes the server's model exactly (`PLATFORM_FEE_RATE = 0.05`) and displays the **server's** `total_charged`, using its own arithmetic only to *detect* a stale price (`pricingDiscrepancy`). Aligning the **web** app is a follow-up PR, outside the Phase 1–4 freeze (D7).

**Notes**
- `react-native-razorpay` and `expo-location` are native modules — the app needs a dev build (`npm run android`) to run them.
- The checkout imports Razorpay lazily so the web target and the test runner report its absence clearly instead of crashing.

---

## Phase 4 — Alerts, reports, push (6–8 d) ✅ complete

**Tasks**
- [x] Alerts tab: warnings feed (filters, pagination), my-location `safety/query` card, warning detail (F-context)
- [x] Live dashboard: 30-s polling dashboard, verified reports feed, sources health (read-only)
- [x] Notification center: list, unread badge (`unread-count`), mark read/read-all, severity chips, deep links (routed from `warning_id` / `related_booking_id` — the ids the push contract's `deep_link` is derived from)
- [x] Push client: expo-notifications setup, permission priming (contextual — `PushPriming` on Alerts + post-booking, never at onboarding), categories + "I'm Safe" action (F6), token registration lifecycle (`POST /devices` / `DELETE`, re-register on every launch)
- [ ] **Backend↔device push test**: send from dev server → physical device (Android first, iOS via EAS preview) · *pending: needs a physical device — checklist written in `mobile/e2e/PUSH_TEST_CHECKLIST.md`*
- [x] Report flow (F5): camera capture-only, GPS attach (with GPS-off fallback → "location missing" warning, F5.5), compress ≤1200px, upload (CS-F), submit, score screen; eligibility enforcement (primer gates unverified users + 403 → friendly message)
- [x] Offline route skeleton (`app/offline.tsx`: cached alerts + emergency numbers, zero-network) + persisted cache wired · *pending on-device verification: survives restart & airplane mode*
- [x] Maestro `report.flow` (camera/location granted via `launchApp.permissions`) + push manual test checklist · *written; running pending a device. `auth.flow` (Phase 2 gate) also written.*

**Gate:**
- [ ] Physical Android device: receives a real push from `POST /safety/simulate-alert` (admin/dev) and deep-links to the warning; "I'm Safe" action acks without opening the app · *pending device*
- [ ] Report submitted from device appears in admin queue (web admin is fine for verification at this stage) with score + signals · *pending device*
- [ ] Notification badge syncs read-state across app restart · *pending device*
- [ ] Airplane mode: app opens → offline screen shows last cached alerts + 112 · *pending device*
- [x] Unauthenticated calls to ack/notifications/reports are rejected (CS-A regression) — asserted live by `npm run check:mobile-contract` (401 × 3)

---

## Phase 5 — Host & admin, settings (6–8 d)

**Tasks**
- [x] Role-aware tab bar (guest/host/admin) + route guards; host dashboard (KPIs, farms/bookings/escrow tabs)
- [x] Host: create farm (F7: 4-step validated form, optional GPS pin with server fallback, amenities, preview), capacity edit, manual warning broadcast (radius slider)
- [x] Admin: console sections (F8): moderation queue + detail with signal breakdown, all bookings, refunds/release (confirm-modals), warning revoke, source health + `/jobs/status`
- [x] Settings: profile edit (`PATCH /auth/me` — real save, unlike web stub), security (logout, logout-all), language switch (en/hi persisted)
- [x] Escrow views scoped per CS-A (host sees own, guest sees own) — enforced by `authz.test.ts` + asserted live by the contract check
- [x] RTL tests: create-farm form validation, moderation decision flow; Maestro `host.flow` + `admin.flow` written (running pending a device)

**Gate:**
- [ ] Seeded host: creates a farm on-device; it appears in Explore without DB poking
- [ ] Seeded admin: moderates a report, revokes a warning, runs an emergency refund — all from the phone
- [ ] Guest/host/admin see exactly their tabs; direct deep-link to `/admin` as guest → redirected
- [ ] Role matrix re-verified against `authz.test.ts` expectations (no drift between docs and enforcement)

---

## Phase 6 — Offline, Hindi, polish, launch (6–8 d)

**Tasks**
- [x] Offline screen finalized (F9): cached alerts, emergency numbers (incl. a cached farm host's number), last-updated timestamps, app version, offline banner translated · *RTL suite `OfflineScreen.test.tsx` (5 tests, zero network); on-device restart/airplane check still pending below*
- [x] Hindi translation pass: all `en` keys → `hi` (bundle parity guarded by `i18n.test.ts` — en/hi identical key sets, every static `t()` resolves in both, runtime switch asserted); language switch persists; risk vocabulary reviewed (लandslide=भूस्खलन, flash flood=अचानक बाढ़, cyclone=चक्रवात, extreme heat=अत्यधिक ताप, thunderstorm=गरज और आकाशीय बिजली, level words हरा/पीला/नारंगी/लाल) — every screen's strings extracted to `t()`, consoles included
- [ ] Performance: bundle ≤ 6 MB gz, cold start ≤ 2.5 s, list image budgets (doc 02 §11) — measure & fix · *bundle measured ≈2.1 MB gz (budget met); cold start 984 ms on a Pixel 8 via `am start -W`; low-end device measurement pending*
- [ ] Sentry RN (source maps uploaded), crash-free session baseline
- [ ] Polish: dynamic type, screen-reader pass on risk chips, haptics, empty/error audit across all screens · *code-level audit done — every list has loading/empty/error states, `allowFontScaling` never disabled, shared components carry roles/labels/live-regions; TalkBack + 200 % scale pass and haptics (`expo-haptics` → rebuild) still pending*
- [ ] Store assets: icons, screenshots (per device class), description (EN+HI), **privacy labels** (camera, location, notifications — with rationales), DPDP consent + privacy policy page (hosted on web)
- [ ] EAS production builds: Android AAB + iOS IPA; Play internal testing track + TestFlight
- [ ] Release engineering: `main` → tag → `eas submit`; OTA (`eas update`) policy documented for non-native fixes
- [ ] Docs: root README mobile section finalized; `docs/mobile/` status checkboxes updated; post-v1 backlog filed

**Gate (launch readiness):**
- [ ] Full Maestro suite green on CI emulator + one manual iOS pass
- [ ] Real-device matrix: 1 low-end Android + 1 recent Android + 1 iPhone — auth, booking, pay (test mode), push, report, offline all pass
- [ ] Backend regression: original 4 suites + Phase 1 suites green; web smoke pass (freeze lifted — D7 ends here)
- [ ] Legal checklist: disclaimer on every risk surface, privacy policy linked at register, photo-retention note in report primer
- [ ] Support runbook: how to rotate `JWT_SECRET`, how to read `/jobs/status`, push token cleanup, refund procedure

---

## 1. Testing strategy (summary)

| Layer | Where | When it runs |
|---|---|---|
| Backend unit/contract (node:test) | `backend/src/tests/` | CI on every PR + local pre-merge |
| Shared logic unit (Jest) | `shared/` + `mobile/__tests__` | CI on every PR |
| Component (RTL-N) | `mobile/` | CI on every PR |
| E2E smoke (Maestro) | `mobile/e2e/` | CI on Android emulator (PRs touching `mobile/app/**`), manual iOS per phase gate |
| Web regression (manual script) | `frontend/` | Phase 1 gate + Phase 6 gate (freeze bookends) |
| Security authz matrix | `backend/src/tests/authz.test.ts` | CI — **cannot regress silently** |

Principle: **the API contract is tested on the server; the app tests behavior against a real dev server** — no mocked envelopes in E2E.

## 2. CI/CD

```
PR ──► mobile-ci.yml: install → lint → tsc → jest → expo export (smoke)
   └─► backend-ci (existing npm test + lint, made a workflow if absent)
main ─► (tag vX.Y.Z) ─► eas build --profile production ─► eas submit (Play internal / TestFlight)
hotfix ─► eas update (JS-only, non-native) with explicit rollback note
```

- Secrets in GitHub Environments (`development`/`production`); `EXPO_ACCESS_TOKEN`, EAS credentials, store service accounts.
- Native-module changes (Razorpay, camera) **require a new build** — OTA never ships native changes (documented in runbook).

## 3. Environments & configuration

| Env | API base | Backend | Data |
|---|---|---|---|
| development | `http://<dev-machine-LAN-IP>:5000/api` | local `docker compose` or `npm run dev` | Supabase dev project **or** mock mode (explicitly logged) |
| staging | `https://api-staging.khetyatra.app/api` | staging VM (Compose) | staging Supabase, Razorpay **test** keys |
| production | `https://api.khetyatra.app/api` | prod VM (Compose, D11) | prod Supabase, Razorpay **live** keys |

Mobile env vars (all `EXPO_PUBLIC_*`, baked at build): `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SENTRY_DSN` (Phase 6), `EXPO_PUBLIC_ENV`. No Razorpay key in the env — it arrives from `/payments/razorpay/order` (web lesson: `NEXT_PUBLIC_RAZORPAY_KEY_ID` was a red herring).

Backend env additions (doc 01): `EXPO_ACCESS_TOKEN?`, `SUPABASE_STORAGE_BUCKET`, `RAZORPAY_SKIP_WEBHOOK_SIG` (dev only).

## 4. Post-v1 backlog (filed, not scheduled)

Maps (map search, hazard polygons, tile-provider decision), web push/PWA parity, WhatsApp/SMS channels + DLT, phone-OTP login, iCal sync, auto escrow release job (24h post check-in), certificate pinning, dark mode, regional languages beyond Hindi, cab booking, insurance partnership, admin web-parity extras (simulate-alert UI), Redis rate limiting, shared design-system package unifying web+mobile, web migration onto `@khetyatra/shared`.

## 5. Risk register (live)

| # | Risk | Sev | Status / mitigation |
|---|---|---|---|
| R1 | Authz holes ship (D13) | Critical | Phase 1 blocking + `authz.test.ts` in CI |
| R2 | Pricing display mismatch (5% vs ₹150+12%) | High | **Resolved in Phase 3** — the mobile app uses the server's model; the web app follows in a separate PR (outside the freeze) |
| R3 | Razorpay RN × Expo build friction | Med | Dev-client from Phase 2; spike scheduled first task of Phase 2 |
| R4 | Mock-DB mode silently fakes writes | Med | Log loud banner in dev builds when `/health` reports `supabaseConnected:false`; staging always real |
| R5 | Email-verify dead-end on mobile | Med | Dual-link emails + manual-continue path (F1); deep link is convenience only |
| R6 | iOS review (location/camera/claims) | Med | Permission rationales, disclaimer everywhere, privacy labels in Phase 6 |
| R7 | Solo bandwidth / scope creep | Med | Out-of-scope list binding; gates block phase advance |
| R8 | Vercel no-cron (D11) | High (ops) | Compose/VM mandatory for staging+prod; `/jobs/status` visible in admin |
| R9 | Push token sprawl | Low | `user_devices` upsert + `DeviceNotRegistered` cleanup in pushService |
| R10 | Hindi translation quality on safety terms | Med | Native review of hazard vocabulary before launch (Phase 6 checklist) |
