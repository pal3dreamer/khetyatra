-- CS-C (docs/mobile/01 §4): push delivery status tracking.
-- Additive only: the web reads `is_read` from notification_log and never
-- touches these columns, so existing queries keep working unchanged.

-- Push attempt outcome per notification: NULL = not attempted yet,
-- 'sent' = at least one Expo ticket accepted, 'failed' = no device accepted it.
ALTER TABLE notification_log
  ADD COLUMN IF NOT EXISTS status VARCHAR(20);
ALTER TABLE notification_log
  ADD CONSTRAINT notification_log_push_status_check
  CHECK (status IS NULL OR status IN ('sent', 'failed'));

-- Expo ticket id(s) for accepted messages (comma-joined when fanned out to
-- multiple devices).
ALTER TABLE notification_log
  ADD COLUMN IF NOT EXISTS provider_message_id TEXT;

-- Same provider id on the alert delivery ledger (status column already exists
-- there with CHECK (sent | delivered | failed)).
ALTER TABLE alert_deliveries
  ADD COLUMN IF NOT EXISTS provider_message_id TEXT;
