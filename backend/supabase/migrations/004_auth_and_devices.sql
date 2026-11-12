-- 004: Mobile session & device infrastructure (docs/mobile/01 CS-B / CS-C)
-- Refresh tokens (rotating, opaque, hashed at rest), push device registry,
-- and one-time password-reset tokens.

-- Rotating refresh tokens: opaque 96-hex tokens, stored as SHA-256 hashes.
create table if not exists refresh_tokens (
  id            bigserial primary key,
  user_id       bigint not null references users(id) on delete cascade,
  token_hash    text not null unique,
  expires_at    timestamptz not null,
  revoked_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists refresh_tokens_user_id_idx on refresh_tokens(user_id);

-- Registered push devices (Expo push tokens from the mobile app).
create table if not exists user_devices (
  id            bigserial primary key,
  user_id       bigint not null references users(id) on delete cascade,
  push_token    text not null,
  platform      text not null check (platform in ('ios', 'android')),
  app_version   text,
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  unique (user_id, push_token)
);
create index if not exists user_devices_user_id_idx on user_devices(user_id);

-- One-time password reset tokens (email flow, 15-minute TTL).
create table if not exists password_reset_tokens (
  id            bigserial primary key,
  user_id       bigint not null references users(id) on delete cascade,
  token_hash    text not null unique,
  expires_at    timestamptz not null,
  used_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists password_reset_tokens_user_id_idx on password_reset_tokens(user_id);
