# 03 — Screen Inventory & Critical Flows

**Status:** Draft · **Applies:** D2 (role tabs), D6 (Khetyatra), D10 (i18n), D14 (risk-card rules)
Screen routes map 1:1 to `mobile/app/` (doc 02 §3). Every screen below specifies its backend dependencies so Phase gating is mechanical.

---

## 1. Information architecture

```
┌─────────────────────────────────────────────────────────┐
│ ONBOARDING (first run, skippable): language → primer    │
├─────────────────────────────────────────────────────────┤
│ AUTH: login · register · verify · forgot · reset        │
├─────────────────────────────────────────────────────────┤
│ TABS (role-aware)                                       │
│  guest:  Explore │ Alerts │ Trips │ Notifs │ Profile    │
│  host:   … adds Host tab                                │
│  admin:  … adds Admin tab                               │
├─────────────────────────────────────────────────────────┤
│ STACK (pushed from tabs)                                │
│  farm/[slug] · farm/[slug]/dates · checkout/[holdId]    │
│  booking/[id] · alerts/warning/[code] · alerts/live     │
│  report/* · notifications │ settings/* · offline        │
│  host/* · admin/*                                       │
└─────────────────────────────────────────────────────────┘
```

Global chrome: `OfflineBanner` (persistent when NetInfo offline), `DisclaimerFooter` on every risk surface, toasts bottom-center.

## 2. Screen inventory

Legend: **E** = existing endpoint, **N** = new (doc 01), **—** = local only.

### 2.1 Auth & onboarding

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `(onboarding)/*` | Language pick (en/hi), permission primers | — | 2 |
| `(auth)/login` | Email+password, `?role=` portal hint, `?redirect=` | **E** `POST /auth/login` | 2 |
| `(auth)/register` | Guest/Host tabs, validation (web `auth-card.tsx` parity) | **E** `POST /auth/register` → gains **N** `refresh_token` | 2 |
| `(auth)/verify` | "Check your email", resend, manual continue, deep-link consume | **E** `GET/POST /auth/verify-email`, `POST /auth/resend-verification` | 2 |
| `(auth)/forgot-password`, `reset-password` | Email token flow | **N** `/auth/forgot-password`, `/auth/reset-password` | 2 |

### 2.2 Guest — Explore & farm

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `(tabs)/index` — **Explore** | Hero-less search: state→district→subdistrict cascade, dates, price/amenity filters, "near me" toggle; farm cards (image, ₹, risk chip) | **N** `GET /farms?limit&cursor&q&…` | 3 |
| `farm/[slug]` | Gallery, **RiskCard**, amenities, safety bar, host card, availability CTA, cancellation/emergency/guidelines | **E** `GET /farms/:slug`, `GET /farms/:slug/risk?date=` | 3 |
| `farm/[slug]/dates` | Month calendar (available/held/booked/past + price), guests stepper, live availability, **15-min hold** with countdown → checkout | **E** `GET /farms/:slug/availability?checkIn&checkOut`, `POST /bookings/hold`; **N** `GET /farms/:slug/availability?month=` | 3 |

### 2.3 Guest — Checkout, trips, escrow

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `checkout/[holdId]` | Order summary (**server quote is source of truth**), cab pickup add-on (location + 6-digit PIN validation), pay | **E** `POST /payments/razorpay/order`, `POST /payments/razorpay/verify` (+ webhook) | 3 |
| `booking/[id]` | Status chips, escrow badge, payment breakdown, **reschedule modal** (weather zero-fee), **"I'm Safe"**, cancel→refund info, emergency contact | **E** `GET /bookings`, `POST /bookings/:id/reschedule`, `POST /safety/alerts/:id/ack`, **N** escrow read (scoped) | 3 |
| `(tabs)/trips` — **Trips** | Upcoming/past bookings, hold countdown banner, weather-risk banner on imminent trips | **E** `GET /bookings?limit&cursor&status` (**N** params) | 3 |

### 2.4 Alerts & notifications

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `(tabs)/alerts` | Active warnings feed (severity/status/source filters), my-location safety card, link to Live | **E** `GET /warnings`, `GET /safety/query` (**N** pagination) | 4 |
| `alerts/warning/[code]` | Warning detail: source, issued/expires, epicenter, impact radius, CFD/DFD explainer, disclaimer | **E** `GET /warnings` | 4 |
| `alerts/live` | Live dashboard: 30-s poll, active broadcasts, verified reports feed (list — **no map in v1**, out of scope) | **E** `GET /warnings`, `GET /reports?status=confirmed`, `GET /safety/sources/health` | 4 |
| `(tabs)/notifications` | Notification center: unread badge, severity chips, mark read / read-all, deep links | **E** `GET /notifications`, `PATCH …/read`, `POST …/read-all`; **N** `GET /notifications/unread-count` | 4 |
| `offline` | Last-cached alerts + emergency numbers (112, NDRF, farm host phone from cache) — works with zero network | persisted Query cache only | 6 |

### 2.5 Citizen report (Path B)

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `report/index` | What/why/privacy primer + eligibility note (verified guests/hosts only) | — | 4 |
| `report/camera` | **Capture-only** camera (no gallery), auto GPS + timestamp, hazard type select, optional details → submit → **score result screen** (score, band, what happens next) | **N** `POST /uploads/photos`, **E** `POST /reports` | 4 |

### 2.6 Host

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `(tabs)/host` | KPI cards, tabs: My Farms (inline capacity edit) / Bookings / Escrow ledger (read-only) | **E** `GET /farms?host_id=`, `PATCH /farms/:slug/capacity`, `GET /bookings`, **N** scoped `GET /escrow` | 5 |
| `host/farms/new` | Multi-section create: cascading geo, GPS pin w/ static-geo fallback, amenities, validation, live guest-card preview | **E** `POST /farms` | 5 |
| `host/warnings/new` | Manual broadcast: farm select, epicenter GPS, severity, duration, **radius slider 2–35 km**, dispatch confirmation | **E** `POST /warnings/manual` | 5 |

### 2.7 Admin

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `(tabs)/admin` | Console sections: **Moderation queue** (photo, score band, signals, confirm/reject/request-info), **All bookings** (filters), **Refunds** (100% emergency refund modal), **Warnings** (revoke, broadcast), **Source health** (adapter freshness + **N** jobs status) | **E** `GET /reports`, `POST /reports/:id/decision`, `GET /bookings`, `POST /escrow/:id/refund\|release`, `POST /warnings/:id/revoke`, `GET /safety/sources/health`; **N** scoped escrow, `GET /jobs/status` | 5 |
| `admin/reports/[id]` | Moderation detail: photo zoom, EXIF/GPS delta table, signal breakdown, reporter history, decision + reason | **E** `GET /reports/:id`, `POST /reports/:id/decision` | 5 |

### 2.8 Profile & settings

| Route | Purpose | Endpoints | Phase |
|---|---|---|---|
| `(tabs)/profile` | Avatar/initials, name, email, phone, verified badge, role switch hint, language, links to settings | **N** `GET/PATCH /auth/me` | 5 |
| `settings/profile` | Edit name/phone, change photo (post-v1), save with real API (web's save is a stub — we do it properly) | **N** `PATCH /auth/me` | 5 |
| `settings/security` | Change password (forgot-flow based), logout, logout-all | **N** refresh revoke | 5 |

## 3. Critical flows (step-by-step)

### F1 — Register → verify → login (Phase 2)

1. Register (role tab, validated) → `POST /auth/register` → store tokens (SecureStore) + profile; response `requiresVerification: true`.
2. Navigate `(auth)/verify`: "We emailed you a link" + **Resend** (rate limit 3/10 min — surface the 429 with a countdown) + "I've verified — Continue".
3. Email link: web link unchanged; `khetyatra://auth/verify?token=` (and universal link) opens app → `GET /auth/verify-email` → success toast → auto-login.
4. "Continue" path: attempt `GET /auth/me`; if `is_verified` false → inline error "Please verify your email first" (never a dead end).
5. Expired token → offer resend. Unverified login → same 401 message as web.

### F2 — Search → farm → dates → hold (Phase 3)

1. Explore: cascade state/district (shared `locations.ts`), optional dates, filters → paginated `GET /farms` (cursor "Load more"; pull-to-refresh).
2. Farm card shows **risk chip** (today's level from `['risk',slug,today]` cache when available).
3. Farm detail: RiskCard with date pills (Today/Tomorrow/+2/+3/+5/+7 — web parity), 5 hazards, each with colour+word+reason+confidence+data time; disclaimer footer; Orange/Red → prominent "Change dates / Cancel free" CTA (D14).
4. "Check availability" → month calendar (CS-E) → guests stepper clamped to `availableSeats` (web's `FALLBACK_MAX_GUESTS=20` logic ported) → **hold** `POST /bookings/hold` → navigate to checkout with `holdId` + `hold_expires_at`.
5. Countdown component ticks from server value (never client-estimated); expiry → auto-return to dates with "Hold expired" toast.

### F3 — Checkout → Razorpay → booking (Phase 3)

1. Order summary renders **server quote** (amount, platform fee, totals — never recompute client-side for display of what will be charged; master-plan risk #2).
2. Optional cab add-on validation (location non-empty, PIN 6 digits) — mirrors web `payment-form.tsx`.
3. `POST /payments/razorpay/order` → `{order_id, amount, key_id, quote}` → `react-native-razorpay` checkout (theme `#1b633e`) → handler returns `{razorpay_payment_id, razorpay_order_id, razorpay_signature}`.
4. `POST /payments/razorpay/verify` (+ booking fields) → 201 → success screen with `booking_code`; invalid signature → failure screen with retry (order reused if still valid).
5. Background: webhook confirms escrow independently — booking detail shows escrow status live (poll on focus).
6. Deep failure paths: hold expired mid-payment (server 409) → offer re-hold at same price; network drop after verify → "Check your trips" (bookings list is the truth) with idempotent retry guidance.

### F4 — Weather reschedule & "I'm Safe" (Phase 3/4)

- **Reschedule:** booking detail → modal (new dates via calendar, reason optional) → `POST /bookings/:id/reschedule` → server decides zero-fee eligibility → success shows new dates + status log entry.
- **I'm Safe:** reachable from (a) push action button, (b) alert detail, (c) booking detail when an active alert affects the stay → `POST /safety/alerts/:id/ack` (JWT required after CS-A) → confirmation state + timestamp; escrow release note ("released 24h after check-in" per README) shown as info.

### F5 — Citizen report (Phase 4)

1. Entry: tab-less (Alerts screen CTA + push prompt after a nearby event) → primer screen (eligibility: verified guest/host; privacy: EXIF used for verification, photos never published raw).
2. Camera: capture-only (`expo-camera`), live overlay shows GPS lock status; on capture → attach `expo-location` fix + device time.
3. Compress ≤1200px JPEG 0.82 (web parity) → `POST /uploads/photos` → `POST /reports` with `photo_url` + EXIF fields + hazard type + details.
4. Result screen: score 0–100 + band (Low/Medium/High) + plain-language next steps ("goes to human moderation", "never auto-published") — mirrors web success screen.
5. Failure: GPS off → allow submit with "location missing" warning (score will be lower — server handles); upload fail → retry with local copy retained in memory only (no gallery, spec 05).

### F6 — Push notification → deep link (Phase 4)

1. Permission priming shown contextually (after first hold, or Alerts screen opt-in) — **not** at onboarding.
2. Notification arrives → foreground: banner + toast; background/killed: system tray.
3. Tap → `core/deep-links.ts` parses `data.deep_link` → routes to warning detail / booking / farm. Unknown link → Alerts tab fallback. Cold-start navigation waits for auth hydrate (guard: unauthenticated → login with `redirect`).
4. "I'm Safe" action button → direct `POST …/ack` → local notification update + badge decrement.

### F7 — Host: create farm & broadcast warning (Phase 5)

- Create farm: 4 sections (basics / location+GPS / amenities / pricing-capacity) with inline validation and a live guest-card preview (web parity), `POST /farms` → success → link to farm detail.
- Broadcast: select farm → epicenter (GPS or manual lat/lng) → severity → duration hours → radius slider 2–35 km → confirm modal showing estimated reach → `POST /warnings/manual` → success with `warning_code`.

### F8 — Admin: moderation decision (Phase 5)

Queue (default `pending_moderation`, priority by score desc) → detail: photo, score band, 7-signal table (GPS delta, EXIF time, camera capture, rainfall corroboration, pHash, official-alert match, AI class), reporter history → Confirm / Reject / Request info + reason → `POST /reports/:id/decision` → optimistic removal from queue + undo toast window (5 s).

### F9 — Offline (Phase 6)

- Any screen, offline: `OfflineBanner` + served persisted cache (stale-while-revalidate with "last updated" timestamp — spec requires showing data time).
- `offline` route: cached last alerts, cached emergency numbers (112 + farm host phone), app version. Zero-network by construction.
- Mutations offline: blocked with clear messaging (holds/payments/reports require network) — no offline queue in v1.

## 4. UX conventions (all screens)

- **Loading:** Skeletons matching final layout (no spinners except in-button); first paint from persisted cache is instant.
- **Empty states:** illustration-free, one sentence + one action (e.g. Trips: "No trips yet → Explore farms").
- **Errors:** toast for transient/actionable; inline field errors for validation; full-screen error only for load failures with Retry.
- **Risk surfaces (D14):** colour **and** word; source + data timestamp; disclaimer footer; Orange/Red → change-date/cancel CTA always visible.
- **Money:** INR via `Intl.NumberFormat('en-IN')` (shared `formatINR`); server quote is authoritative.
- **Dates:** `en-IN` long format for humans, ISO for API; all times labelled IST where shown to users.
- **i18n:** every user-facing string via `t('key')` from day one (D10) — English bundle is the source; Hindi pass in Phase 6.
- **Accessibility:** ≥44 pt targets, dynamic type respected on iOS (allow scaling for text, not icons), colour never the sole signal (word always present — also a safety requirement), screen-reader labels on risk chips.
- **Haptics:** light impact on hold start/expiry, success/failure on payment, notification-received nudge off by default.

## 5. Endpoint → screen traceability (phase gating)

| Phase | Blocked until these endpoints exist (doc 01) |
|---|---|
| 2 | CS-B (login/refresh/me/forgot), CS-A (login paths unbroken) |
| 3 | CS-D (paginated farms/bookings), CS-E (calendar), CS-A (booking/report require JWT) |
| 4 | CS-C (devices + unread-count + push), CS-F (uploads), CS-A (ack/notifications no fallbacks) |
| 5 | CS-A (scoped escrow, admin gates), CS-G (`/jobs/status` for source-health screen) |
| 6 | none — offline/i18n/polish only |
