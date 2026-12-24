-- 单快照表，与 JSON persist 等价，便于未来切 Postgres
CREATE TABLE IF NOT EXISTS app_snapshot (
  id SMALLINT PRIMARY KEY DEFAULT 1,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);