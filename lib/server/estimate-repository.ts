import { ESTIMATE_SCHEMA_STATEMENTS } from "../../db/schema";
import { parseEstimateSnapshot, serializeEstimateSnapshot, type EstimateSnapshot } from "../calculator/snapshot";

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  run(): Promise<unknown>;
  first<T = unknown>(): Promise<T | null>;
}

export interface D1DatabaseLike {
  prepare(sql: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown>;
}

export class EstimateAlreadyExistsError extends Error {
  constructor() {
    super("estimate_already_exists");
    this.name = "EstimateAlreadyExistsError";
  }
}

export async function initializeEstimateSchema(database: D1DatabaseLike): Promise<void> {
  const statements = ESTIMATE_SCHEMA_STATEMENTS.map((sql) => database.prepare(sql));
  await database.batch(statements);
  await database.prepare("PRAGMA optimize").run();
}

const INSERT_SQL = `INSERT INTO estimates (
  id, created_at, schema_version, catalog_version, locale, total_tetri, snapshot_json
) VALUES (?, ?, ?, ?, ?, ?, ?)`;

const FIND_SQL = "SELECT snapshot_json FROM estimates WHERE id = ? LIMIT 1";

function isUniqueConstraint(error: unknown): boolean {
  return error instanceof Error && /unique constraint|constraint failed/i.test(error.message);
}

export function createEstimateRepository(database: D1DatabaseLike) {
  return {
    async insert(snapshot: EstimateSnapshot): Promise<void> {
      const canonicalSnapshot = serializeEstimateSnapshot(snapshot);
      try {
        await database
          .prepare(INSERT_SQL)
          .bind(
            snapshot.calculationId,
            snapshot.createdAt,
            snapshot.schemaVersion,
            snapshot.catalogVersion,
            snapshot.locale,
            snapshot.totalTetri,
            canonicalSnapshot,
          )
          .run();
      } catch (error) {
        if (isUniqueConstraint(error)) throw new EstimateAlreadyExistsError();
        throw error;
      }
    },

    async findById(calculationId: string): Promise<EstimateSnapshot | null> {
      const row = await database
        .prepare(FIND_SQL)
        .bind(calculationId)
        .first<{ snapshot_json: string }>();
      return row ? parseEstimateSnapshot(row.snapshot_json) : null;
    },
  } as const;
}
