# 01 — Backend Changes for Mobile

**Status:** Draft · **Depends on:** 00 D5 (no rewrite), D7 (additive-only), D13 (security blocking), D8 (Expo push)
**Ground rules:** additive-only contract changes; web (`frontend/`) must keep working unchanged; every new endpoint lands with `node:test` coverage; migrations are new numbered SQL files under `backend/supabase/migrations/`.

---

## 1. Change sets (in delivery order)

| CS | Name | Phase | Blocking? |
|---|---|---|---|
| CS-A | Security & authorization hardening | 1 | **Yes — ship blocker** |
| CS-B | Auth: profile, password reset, refresh/logout | 1 | Yes |
| CS-C | Devices & push transport | 1 (transport), 4 (client wiring) | Yes for launch |
| CS-D | Pagination + search on list endpoints | 1 | Yes |
| CS-E | Availability calendar | 1 | Yes (Phase 3) |
| CS-F | Photo upload endpoint | 1 | Yes (Phase 4) |
| CS-G | Ops: jobs, rate limits, env hygiene | 1–2 | Recommended |

---

## 2. CS-A — Security & authorization hardening (blocking)

File references: `backend/src/middleware/auth.ts`, `backend/src/routes/*.ts`, `backend/src/controllers/*`.

### 2.1 New middleware

```ts
// middleware/auth.ts additions
requireRole("admin")            // 403 unless decoded.user_type === "admin"
requireRole("host", "admin")    // existing requireHost generalized
requireSelfOrRole(paramName, "admin")  // e.g. escrow scoped by resource ownership
```

### 2.2 Endpoint-by-endpoint fixes

| Endpoint | Current guard | Required guard | Notes |
|---|---|---|---|
| `GET /escrow` | **none (public, full ledger + guest PII)** | JWT + scoped: admin → all; host → payments on own farms; guest → own payments | Response keeps shape; filtering happens in query |
| `POST /escrow/:paymentId/release` | any JWT | **admin only** (auto-release job later, out of v1 scope) | Money movement |
| `POST /escrow/:paymentId/refund` | any JWT | **admin only** | Money movement |
| `POST /reports/:id/decision` | any JWT | **admin only** | Moderation |
| `POST /warnings/:id/revoke` | any JWT (**no role/ownership check**) | JWT + admin, or host owning `farm_id` | |
| `POST /warnings/manual` | JWT + requireHost | unchanged | already correct |
| `POST /safety/simulate-alert` | optionalAuth | JWT + **admin only** | TEST alerts |
| `POST /safety/alerts/:id/ack` | optionalAuth + `\|\| 3` fallback | **JWT required**, no fallback | "I'm Safe" must be attributable |
| `POST /bookings`, `POST /bookings/hold` | optionalAuth + `\|\| 3` | optionalAuth **removed** → JWT required | Anonymous hold/booking was demo-only; mobile always has a token. *Web impact:* checkout already forces login (`booking-card.tsx`), so behavior is unchanged in practice. Verify before flipping. |
| `POST /reports` | optionalAuth + `\|\| 3` | JWT required (spec `05`: verified guests/owners only) | Aligns Path B with spec |
| `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` | JWT + `\|\| 7` | JWT only, no fallback | |
| `POST /payments/*` verify/order | JWT | unchanged | already correct |
| `POST /payments/webhook` | signature checked **only in production** | signature checked **always**; allow explicit `RAZORPAY_SKIP_WEBHOOK_SIG=1` for local dev | |

### 2.3 Secrets & config hygiene (`backend/src/config/env.ts`)

- Delete the stale `../AgroWeb/.env*` loader (path doesn't exist in this repo).
- `JWT_SECRET`: **throw at boot** when `NODE_ENV=production` and secret is missing/`super-secret-jwt-key-agrosafe-2026`.
- Fail fast (warn loudly + disable login) when `SUPABASE_*` are placeholders in production instead of silently entering mock mode.

### 2.4 Tests (CS-A)

`backend/src/tests/authz.test.ts` — table-driven: for each guarded endpoint × {anonymous, guest, host, admin} assert 200/401/403. This is the regression net for D13.

---

## 3. CS-B — Auth & session

### 3.1 Schema — `migrations/004_auth_and_devices.sql`

```sql
create table refresh_tokens (
  id            bigserial primary key,
  user_id       bigint not null references users(id) on delete cascade,
  token_hash    text not null,          -- sha256 of opaque 64-char token
  expires_at    timestamptz not null,
  revoked_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index on refresh_tokens(user_id);

create table user_devices (
  id            bigserial primary key,
  user_id       bigint not null references users(id) on delete cascade,
  push_token    text not null,          -- Expo push token (ExponentPushToken[...])
  platform      text not null check (platform in ('ios','android')),
  app_version   text,
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  unique (user_id, push_token)
);
```

### 3.2 Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/login` | public | **additive:** response gains `refresh_token` (existing `token`/`user` untouched → web unaffected) |
| POST | `/auth/register` | public | **additive:** response gains `refresh_token` |
| POST | `/auth/refresh` | public (body: `refresh_token`) | rotate: revoke old row, issue new refresh + new access JWT (7d, same claims as today). 401 on expired/revoked → client forces logout |
| POST | `/auth/logout` | JWT | revoke body `refresh_token` (and optionally all tokens for the user: `all: true`) |
| GET | `/auth/me` | JWT | **changed:** returns full DB profile `{id, first_name, last_name, email, phone_number, user_type, is_verified, created_at}` — no longer token claims only. *Web impact:* web reads only fields it already had; verify `auth-context.tsx` usage in Phase 1 |
| PATCH | `/auth/me` | JWT | `{first_name?, last_name?, phone_number?}` → updated profile |
| POST | `/auth/forgot-password` | public, rate-limited (reuse `emailRateLimiter`) | `{email}` → always `{message:"If the account exists…"}` (no enumeration); if user exists, email a 32-char token (15 min TTL, hashed in a `password_reset_tokens` table added in 004) |
| POST | `/auth/reset-password` | public | `{token, password}` → bcrypt rehash, revoke all refresh tokens, 200 |
| GET | `/auth/verify-email?token=` | public | unchanged; **additive:** mobile deep-links here via `khetyatra://auth/verify?token=` — see §3.3 |

Email template change (`backend/src/services/emailService.ts`): verification + reset emails include **both** the web link (`${APP_URL}/login?verify_token=…`, unchanged) and a `khetyatra://` deep link. Reset link likewise.

### 3.3 Deep-link strategy

- Android App Links / iOS Universal Links on `https://khetyatra.app/…` (production domain decision: use the existing `APP_URL` host with `/.well-known/assetlinks.json` + `apple-app-site-association`), **plus** custom scheme `khetyatra://` as the always-works fallback.
- MVP path that never blocks: register response already returns `verificationToken`; mobile shows "check your email" with **Resend** and a manual "I already verified → Continue" that simply retries login and surfaces the `is_verified` 401 message. Deep link is the convenience path, not the only path.

### 3.4 Tests

`authSession.test.ts`: register→login→refresh rotation→old token rejected→logout→refresh rejected; forgot→reset→old password fails→refresh tokens revoked; `GET /auth/me` returns DB fields.

---

## 4. CS-C — Devices & push transport (D8)

### 4.1 Endpoints

| Method | Path | Auth | Body → response |
|---|---|---|---|
| POST | `/devices` | JWT | `{push_token, platform, app_version?}` → upsert by `(user_id, push_token)` → `{ok}` |
| DELETE | `/devices/:push_token` | JWT | ownership-checked delete → `{ok}` (called on logout + token rotation) |
| GET | `/notifications/unread-count` | JWT | `{count}` (for the tab badge) |

### 4.2 Send path

- New `backend/src/services/pushService.ts` using **`expo-server-sdk`**:
  - `sendPush(userId | userIds, {title, body, data})` → chunks of 100, handles `DeviceNotRegistered` (delete row), `MessageTooBig`, rate limits; writes real status into `notification_log` / `alert_deliveries` (`status: sent | failed`, `provider_message_id`).
- Wire into `notificationService.ts` (the single choke point where `notification_log` rows are created) so **every** existing in-app notification gains a push attempt with zero call-site changes.
- `data` payload contract (drives deep links, doc 03 §6):

```json
{
  "kind": "alert | booking | report | system",
  "notification_id": 123,
  "severity": "Orange",
  "deep_link": "khetyatra://alerts/warnings/W-2026-0142"
}
```

- **MVP targeting:** push only to users affected by the alert (guests with active/imminent bookings at the farm + the host) — matches `spec_docs/05` "impact-only sending". Never mass-broadcast (also a spec security rule).

### 4.3 Env

New: `EXPO_ACCESS_TOKEN` (optional — Expo push service works tokenless with lower rate limits; set for production quotas). No FCM/APNs keys needed (D8).

---

## 5. CS-D — Pagination & search (additive envelope)

**Contract rule:** keep `data` as an array (web ignores extra fields); add siblings.

```jsonc
// GET /farms?limit=20&cursor=<opaque>&q=…&min_price=…&max_price=…&sort=price_asc|price_desc|newest&near_lat=…&near_lng=…&radius_km=…&amenities=…
{ "success": true, "count": 20, "data": [ … ], "next_cursor": "eyJvIjoxMjN9" | null }
```

| Endpoint | Add params | Notes |
|---|---|---|
| `GET /farms` | `limit` (default 20, max 50), `cursor`, `q`, `min_price`, `max_price`, `sort`, `near_lat/near_lng/radius_km` (haversine; `haversine_km()` already exists in schema), `amenities` (csv) | default sort: relevance/id — **web sends no params → gets page 1 of 20 instead of everything.** That is a behavior change: acceptable? **No.** To keep web byte-identical: only paginate when `limit`/`cursor` is present; unparameterized requests keep returning the full list. Mobile always sends `limit`. |
| `GET /bookings` | `limit`, `cursor`, `status` | role scoping unchanged |
| `GET /notifications` | `limit` (default 20), `cursor`, `unread=1` | |
| `GET /warnings` | `limit`, `cursor`, `status`, `severity` | |
| `GET /reports` | `limit`, `cursor`, `status` | |
| `GET /escrow` | `limit`, `cursor` | now auth-scoped (CS-A) |

Cursor: opaque base64 of the ordering key (e.g. `id` desc / `dispatched_at` desc). Implementation: shared `paginate(query, {limit, cursor})` helper in `backend/src/services/` to avoid six divergent implementations.

---

## 6. CS-E — Availability calendar

`GET /farms/:slug/availability?month=YYYY-MM-DD` (new; existing `?checkIn&checkOut` endpoint stays for the booking card)

→ 200:

```jsonc
{
  "success": true,
  "data": {
    "month": "2026-12",
    "max_guests": 10,
    "days": [
      { "date": "2026-12-01", "status": "available|held|booked|past", "price": 4500 },
      …
    ]
  }
}
```

Reads the existing `availability` table (created by seed / on-demand by `bookingService`). Days with no row = available at `farms.nightly_rate`. Past dates flagged `past` (client greys them out). Powers the Phase 3 date picker; also fixes the current limitation where availability requires explicit checkIn/checkOut (explore finding: "no calendar").

---

## 7. CS-F — Photo upload endpoint

`POST /uploads/photos` — `multipart/form-data`, field `photo`, JWT required.

- Validation: `image/jpeg|png|webp`, ≤ 10 MB (matches web validation), re-encode via `sharp`? **No** — spec `05` requires preserving EXIF for credibility signals. Store original bytes.
- Storage: **Supabase Storage** bucket `incident-photos` (private) when live; in mock mode, write to `backend/.uploads/` (dev only).
- Response: `{ photo_url, signed_url (24h), width, height, bytes, captured_at? }`.
- `POST /reports` then accepts `photo_url` from this endpoint (existing contract) — no report-schema change. Client also still sends `photo_exif_lat/lng/time` as today.
- Env: `SUPABASE_STORAGE_BUCKET` (default `incident-photos`).

Web's base64 path keeps working (no web changes, D7).

---

## 8. CS-G — Ops & environment

| Item | Action | Phase |
|---|---|---|
| Background jobs on Vercel | Document + enforce D11: production runs `docker compose up` (jobs start in `server.ts` when `!VERCEL`). Add a `GET /jobs/status` (last run timestamps per job) so the app's admin source-health screen can show scheduler liveness | 1 |
| Rate limiter | Keep in-memory for v1 but key on **`user_id ?? ip`** (cellular NAT shares IPs → 429 storms). Redis is post-v1 | 1 |
| `zod` | It's already a dependency but unused — introduce `validate(schema)` middleware on **new** endpoints only (don't refactor existing controllers in v1) | 1 |
| Stale env loader | Remove `../AgroWeb/.env*` references (§2.3) | 1 |
| README fixes | Correct `/payments/create-order` → `/payments/razorpay/order` docs; add mobile endpoints to the API table | 2 |
| CORS | Leave `cors()` open (D7: web behavior unchanged); mobile is origin-less. Revisit with allow-list post-v1 | — |

---

## 9. Delivery order & acceptance (Phase 1 gate)

1. **CS-A** + `authz.test.ts` green → *security gate*
2. **CS-B** + `authSession.test.ts` green → *mobile login possible*
3. **CS-D** + paginate helper + list tests → *mobile lists possible*
4. **CS-E** + calendar test → *Phase 3 unblocked*
5. **CS-C** (schema + endpoints + pushService) → *Phase 4 unblocked* (real device push tested in Phase 4)
6. **CS-F** → *Phase 4 unblocked*
7. **CS-G** hygiene pass

**Phase 1 acceptance:** all existing suites (`npm test`: 4 suites) + new suites green; `npm run lint` clean; a curl script (extend `SYSTEM_UPGRADE_MANUAL.md` §4) exercises every new endpoint; web app regression pass (login, search, book, pay-test-mode, notifications) confirms additive-only promise.

**Estimated effort:** 5–7 working days.
