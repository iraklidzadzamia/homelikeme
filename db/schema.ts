export const CREATE_ESTIMATES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS estimates (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  catalog_version TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('ka', 'en')),
  total_tetri INTEGER NOT NULL CHECK (total_tetri >= 0),
  snapshot_json TEXT NOT NULL
)`;

// The primary key is the only lookup path in v1, so a second index would be redundant.
export const ESTIMATE_SCHEMA_STATEMENTS = [CREATE_ESTIMATES_TABLE_SQL] as const;
