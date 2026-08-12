CREATE TABLE IF NOT EXISTS estimates (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  catalog_version TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('ka', 'en')),
  total_tetri INTEGER NOT NULL CHECK (total_tetri >= 0),
  snapshot_json TEXT NOT NULL
);

PRAGMA optimize;
