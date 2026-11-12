# 00 — Master Plan: Khetyatra Mobile App

**Status:** Draft for walkthrough · **Owner:** sole technical owner (full authority over stack, conventions, scope)
**Date:** 2026-11-12

---

## 1. What we are converting

AgroSafe Travel is a working web platform (Next.js 15 + Express/TS + Supabase/Postgres)
that does three things:

1. **Agrotourism booking** — searchable farmstay catalog, 15-minute atomic seat holds,
   Razorpay checkout, escrow-protected payments, weather-aware free rescheduling.
2. **Multi-hazard risk intelligence** — deterministic rule engine (landslide, flood,
   cyclone, heat, thunderstorm) precomputed per farm × date × hazard, with an
   official-alert floor (IMD/SACHET can escalate, never de-escalate) and a fifth
   state: *Insufficient data* (never defaults to "safe").
3. **Disaster response** — official alert broadcast, citizen photo reports with
   7-signal credibility scoring + human moderation, "I'm Safe" check-in, in-app
   notification log.

The web app is already mobile-*responsive*, but the product spec
(`spec_docs/01`, `spec_docs/07`) was written PWA-first, and the codebase has **no
push notifications, no PWA manifest, and no service worker** — the two capabilities
that matter most for a safety product used on weak rural networks. This project
delivers a **native app** instead: reliable push, native camera (mandatory for the
Path B photo evidence flow), secure credential storage, GPS, and store distribution.

## 2. Current state (what we inherit)

| Layer | State | Mobile impact |
|---|---|---|
| Backend API | Express 4 + TS, uniform `{success, data\|error}` envelope, stateless Bearer JWT (7d), mounted at `/api` and `/` | Contract is already mobile-friendly (no cookies). Additive changes only. |
| Auth | Custom JWT, **no refresh, no logout, no password reset**; `/auth/me` returns token claims only; email-verify links point at a web URL | Must extend before ship |
| Lists | `/farms`, `/bookings`, `/notifications`, `/warnings`, `/reports`, `/escrow` all return **unbounded arrays** | Must paginate |
| Push | `notification_log` / `alert_deliveries` tables exist with a `Push` channel, but **zero transport** (no FCM/APNs/Expo) | Net-new work |
| Payments | Razorpay order → checkout.js (web script) → verify (HMAC). `key_id` returned by order API | Swap in Razorpay's native RN SDK, same server contract |
| Uploads | No upload endpoint — clients POST base64 JSON (≤15 MB) | Add a real upload endpoint |
| Authorization | **Holes:** `GET /escrow` public (full ledger + PII), moderation & money-movement endpoints (`/reports/:id/decision`, `/escrow/:id/release\|refund`, `/warnings/:id/revoke`) accept *any* JWT with no role check, demo fallbacks (`req.user?.id \|\| 3`) | Blocking — fix in Phase 1 |
| Web frontend | 17 routes, hand-rolled UI primitives (no shadcn), Tailwind v4 tokens, logic in `src/lib/` (api client, pricing, risk display, locations) | Frozen during mobile build; logic ported to `shared/` |
| Specs | `spec_docs/00–08` describe target architecture (OTP login, WhatsApp/SMS, offline PWA) that differs from the implementation | We build to the *implemented* system, not the aspirational spec |

## 3. Owner decisions (ADR log)

Each decision is final unless a later document explicitly supersedes it (with a
superseded-by note). Alternatives considered were rejected for the stated reason.

| # | Decision | Rationale | Rejected alternatives |
|---|---|---|---|
| **D1** | **Expo (React Native) + TypeScript** for iOS + Android, one codebase | The entire existing codebase is TypeScript/React — maximum reuse of types, pricing, risk-display logic, API normalizers, and team knowledge. Expo gives push (expo-notifications), camera, GPS, secure store, deep links, and EAS build/submit without maintaining native projects by hand. | **Flutter** (rewrite all logic in Dart, zero reuse), **Native Kt/Swift** (two codebases), **PWA** (the spec's original choice — rejected: unreliable push on iOS, no store distribution, weak camera/EXIF control for the evidence flow) |
| **D2** | **One super-app with role-based tab sets** (guest / host / admin) | Roles live in one JWT (`user_type`); web already gates routes by role. One app, one store listing, conditional tabs. | Three separate apps (triple maintenance), admin-only web (rejected: host needs mobile most — they are in the field) |
| **D3** | **Repo becomes npm workspaces: `shared/` + `mobile/`**; `backend/` and `frontend/` stay standalone with their own lockfiles | Docker/Vercel builds of backend & frontend keep working untouched. `shared/` holds domain types, pricing, risk constants, geo data, zod schemas, API normalizers — consumed by mobile on day one, web migrated later (mechanical change, post-v1). | Full monorepo migration now (risks breaking two deployed apps for no immediate gain), copy-paste port (guaranteed drift) |
| **D4** | **TanStack Query (server state) + Zustand (session/UI)**; tokens in Expo SecureStore | Query gives caching, polling, background refetch, and offline persistence out of the box — exactly what a poll-heavy risk/alert app needs. Zustand is the smallest thing that works for auth/session. | Redux Toolkit (overkill), React Context alone (no caching — the web app's known pain), React Query + MMKV (SecureStore for secrets, AsyncStorage/MMKV for cache) |
| **D5** | **Backend stays Express/TS — no rewrite, no FastAPI** | `spec_docs/01` describes Python/FastAPI+Redis as a *target*; the implemented Node backend has passing tests and a working risk engine. Rewriting it while adding a mobile client doubles risk for zero user value. | FastAPI rewrite (spec-faithful but throwaway work) |
| **D6** | **Brand: "Khetyatra"** (खेत = farm, यात्रा = journey); display name *Khetyatra*, package `com.khetyatra.app`, npm scope `@khetyatra/*`. "AgroSafe" remains the platform/technical codename. | The web auth header already says KHETYATRA; the name is memorable, Indian, and domain-true. Resolves the existing AgroSafe/Khetyatra inconsistency. | Keeping "AgroSafe Travel" (generic, safety-only, doesn't sell the *journey*) |
| **D7** | **Web frontend is frozen** during Phases 1–4 (bugfixes only) | No regression tests exist for the web app; every shared change doubles as a web deployment risk. Mobile ships against the same API contract first. | Co-evolving both clients (slower, riskier) |
| **D8** | **Push via Expo Push Service** (FCM + APNs under the hood), backend uses `expo-server-sdk` | Zero credential plumbing vs. raw FCM/APNs; single token type; later swappable. Web push (VAPID) is a separate post-v1 concern. | firebase-admin directly (needs separate APNs/FCM setup), OneSignal (vendor lock-in) |
| **D9** | **Payments: `react-native-razorpay` official SDK**, same server contract (`/payments/razorpay/order` → native checkout → `/payments/razorpay/verify` → webhook) | Web checkout.js cannot run natively. The server already returns `key_id`, amounts in paise, and does HMAC verification — nothing server-side changes. | Razorpay web checkout in a WebView (fragile, blocked by some UPI apps), UPI intent deep-linking by hand |
| **D10** | **English at MVP; i18n scaffolding (react-i18next) from day one; Hindi translation pass before public launch** | Spec (`spec_docs/07`) mandates Hindi+English, but shipping untranslated strings behind a language toggle is worse than English-only. Infrastructure early, content late. | Hindi-first (delays MVP), no i18n (blocks spec compliance) |
| **D11** | **Backend runs via Docker Compose/VM in production, not Vercel serverless** | On Vercel, background jobs never start (`!process.env.VERCEL` guard): hold expiry, hazard precompute, and alert polling silently die → stale risk data and stuck inventory. Compose already exists. | Vercel + external cron (more moving parts, still no long-running workers) |
| **D12** | **Trunk-based development**: short-lived feature branches → PR → squash to `main`; Conventional Commits; CI gates on lint/typecheck/tests | Solo-owner velocity with an audit trail. Matches the existing repo (no release branches observed). | Git-flow ( ceremony without contributors) |
| **D13** | **Authorization fixes are Phase 1, blocking** — money movement and moderation get `requireAdmin`; demo-user fallbacks die; `GET /escrow` gets scoped | Shipping a native app multiplies the attack surface (any phone with the app). These are not optional hardening. | "Fix later" (rejected: a public escrow ledger with guest PII is a ship-blocker) |
| **D14** | **v1 screens are built to the risk-card UX rules** from `spec_docs/04`: colour **and** word, one-line reason, data time/source, disclaimer, prominent change-date/cancel on Orange/Red | This is the product's core safety contract; a mobile redesign that softens it would be a liability. | Fancy map-first UI (maps are post-v1; see scope) |

## 4. Scope

### 4.1 In scope for v1 (store launch)

- Auth: register (guest/host), login, email verification (deep link + fallback), logout, forgot/reset password, profile view/edit.
- Guest: farm search/filter (state/district/date/price/amenities + near-me), farm detail with gallery, **risk card (5 hazards, 4 levels + Insufficient data)**, month availability calendar, 15-min hold with countdown, checkout with cab pickup add-on, Razorpay payment, bookings list, booking detail, weather reschedule, **"I'm Safe" check-in**, escrow status view.
- Alerts: warnings feed, live hazard dashboard (polling), safety query for current location, push notifications with deep links + "I'm Safe" action, notification center (unread badge, mark read).
- Citizen reports: in-app camera capture (no gallery, per spec), GPS, hazard type, credibility score result screen.
- Host: dashboard (KPIs), my farms, create farm (cascading geo + GPS), seat capacity edit, bookings for own farms, escrow ledger (read-only), manual warning broadcast.
- Admin: moderation queue with signal breakdown + confirm/reject, all-bookings view, refunds (100% emergency), warning revoke, source-feed health.
- Cross-cutting: offline screen (last alerts + emergency numbers 112), Hindi/English i18n scaffolding + Hindi content, role-based tabs, deep links, error/empty/loading conventions.

### 4.2 Out of scope for v1 (explicit backlog)

- Interactive maps (map search, hazard polygons) — post-v1, needs tile provider decision (`spec_docs/08` checklist item).
- WhatsApp / SMS / DLT channels — backend has no transport; push covers v1.
- Phone-OTP login — spec's target; needs DLT registration first. Email+password ships.
- iCal sync (Airbnb/Booking.com), cab partners, travel insurance, split payouts.
- Web push for the browser app; PWA service worker.
- Dark mode; tablet-specific layouts; iPad store category.
- Auto escrow release job (24h after check-in) — v1 keeps manual admin release, as today.
- Earthquake/forest-fire hazards; AI translation; safety concierge.

### 4.3 Explicit non-goals

- No backend rewrite, no database redesign (additive migrations only).
- No redesign of the web app; no shared design-system package across web/mobile (tokens are ported, not unified, until post-v1).
- No microservices extraction.

## 5. Phase overview

| Phase | Name | Deliverable | Est. (solo eng) |
|---|---|---|---|
| 0 | Planning | This document set, walkthrough, approval | done pending review |
| 1 | Backend readiness | Security fixes + refresh auth + devices/push + pagination + uploads + availability calendar; tests green | 5–7 d |
| 2 | Scaffold & auth | Expo app boots on iOS/Android, design system, auth flows, deep links, CI green | 4–5 d |
| 3 | Guest journey | Search → farm detail → risk card → hold → checkout → Razorpay → bookings/reschedule/"I'm Safe" | 7–9 d |
| 4 | Alerts & reports | Warnings/live dashboards, push end-to-end, citizen photo report flow, notification center | 6–8 d |
| 5 | Host & admin | Host dashboard/farm-create/warning-broadcast; admin moderation/refunds/source health; settings | 6–8 d |
| 6 | Launch | Offline screen, Hindi content, perf/polish, EAS builds, TestFlight/internal testing, store submission | 6–8 d |

Total: **~35–45 working days (7–9 weeks)** to store submission.
Phases 3–5 can partially overlap with the following phase's scaffolding.

## 6. Top risks

| Risk | Impact | Mitigation |
|---|---|---|
| Backend authz holes ship with the app | Critical (PII leak, money movement by any user) | D13: Phase 1 blocking; regression tests on role gates |
| Pricing display mismatch: web `pricing.ts` uses ₹150/night service fee + 12% tax, backend quote uses 5% platform fee | Wrong price shown → payment/verify mismatch, refunds | Phase 3: make mobile render the **server quote** as source of truth; reconcile web in a follow-up |
| Razorpay native SDK + Expo (needs dev client/prebuild, not Expo Go) | Build friction | Use `expo-dev-client` + config plugin from day one; EAS Build for store artifacts |
| No backend tests for new endpoints; mock-DB mode silently fakes writes | Regressions invisible | Every Phase 1 endpoint lands with node:test coverage; run tests against real Supabase in CI when available |
| Solo bandwidth across 6 phases | Scope creep, unfinished polish | Phase gates with acceptance criteria (doc 04); out-of-scope list is binding |
| Weak-network usage at farms (the core use case) | App feels broken offline | Offline screen in v1 (cached alerts + 112), Query persistence, polling with backoff |
| Email verification links are web URLs | Mobile users stuck at verify | Phase 1 returns token to client; mobile uses deep link (universal/app links) with paste-token fallback |
| iOS App Store review (location + camera + health-adjacent claims) | Delay | Permission rationales in-app, disclaimer on every risk surface, privacy labels prepared in Phase 6 |

## 7. Working conventions (owner's defaults)

- **Language:** TypeScript strict everywhere; `noUncheckedIndexedAccess` in mobile.
- **Commits:** Conventional Commits (`feat(mobile): …`, `fix(backend): …`).
- **Branches:** `feat/*`, `fix/*` → PR → squash-merge to `main`. No long-lived branches.
- **Docs:** this `docs/mobile/` set is updated in the same PR as any decision change.
- **Code style:** Prettier (printWidth 100, single quotes, trailing commas) + ESLint in `mobile/`; backend keeps its existing `tsc --noEmit` lint.
- **API rule:** additive-only changes during Phases 1–4 (web is frozen per D7 but must keep working).
- **Testing rule:** new backend endpoints require node:test coverage; mobile business logic (pricing, risk mapping, normalizers) requires unit tests before UI work on that feature merges.
- **UI rule:** every risk/hazard surface shows colour **and** word, source + time, and the disclaimer (D14).

## 8. Approval gate

Walkthrough checklist before Phase 1 starts:

- [ ] Decisions D1–D14 accepted (or amended with supersede notes)
- [ ] Scope §4 accepted — especially maps/WhatsApp/OTP being out of v1
- [ ] Phase estimates and ordering accepted
- [ ] Brand name (D6) accepted — `com.khetyatra.app` is hard to change after store submission
- [ ] Backend deployment decision (D11: Compose/VM, not Vercel) accepted
