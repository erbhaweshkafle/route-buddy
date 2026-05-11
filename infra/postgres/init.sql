-- Routing Buddy — Postgres schema (logs + analytics only).
-- Runs automatically on first container boot via /docker-entrypoint-initdb.d.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── analytics_events ────────────────────────────────────
-- High-volume append-only table. event_data is kept as jsonb so we don't
-- need schema migrations for new event shapes.
CREATE TABLE IF NOT EXISTS analytics_events (
  id         BIGSERIAL PRIMARY KEY,
  user_id    TEXT,                         -- Mongo ObjectId as string, nullable for anon events
  event_type TEXT        NOT NULL,
  event_data JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id
  ON analytics_events (user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type
  ON analytics_events (event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON analytics_events (created_at DESC);

-- ─── activity_logs ───────────────────────────────────────
-- Backend/admin actions. Used by the admin panel's audit views.
CREATE TABLE IF NOT EXISTS activity_logs (
  id         BIGSERIAL PRIMARY KEY,
  user_id    TEXT,
  action     TEXT        NOT NULL,
  metadata   JSONB       NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id
  ON activity_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
  ON activity_logs (created_at DESC);
