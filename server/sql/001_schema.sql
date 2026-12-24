-- 宠·境 (PetRealm) 业务表：按实体分 namespace，每行一条记录（data 为 JSONB 文档）
CREATE TABLE IF NOT EXISTS kv_json (
  namespace TEXT NOT NULL,
  id TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (namespace, id)
);

CREATE INDEX IF NOT EXISTS idx_kv_json_namespace ON kv_json (namespace);

CREATE TABLE IF NOT EXISTS kv_string_map (
  namespace TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (namespace, key)
);

CREATE TABLE IF NOT EXISTS kv_set (
  namespace TEXT NOT NULL,
  member TEXT NOT NULL,
  PRIMARY KEY (namespace, member)
);

CREATE TABLE IF NOT EXISTS kv_json_blob (
  namespace TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);