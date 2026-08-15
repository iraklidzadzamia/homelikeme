import { describe, expect, it } from "vitest";

import { ESTIMATE_SCHEMA_STATEMENTS } from "../../db/schema";
import {
  EstimateAlreadyExistsError,
  createEstimateRepository,
  initializeEstimateSchema,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
} from "../../lib/server/estimate-repository";
import { createEstimateSnapshot, serializeEstimateSnapshot, type EstimateSnapshot } from "../../lib/calculator/snapshot";

function storedSnapshot(): EstimateSnapshot {
  return createEstimateSnapshot({
    calculationId: "calc_repo_01",
    createdAt: "2026-08-13T10:00:00.000Z",
    locale: "ka",
    project: { area: "20", city: "tbilisi", condition: "new" },
    rooms: [],
    selections: [{ scopeId: "project", itemId: "AR-001", quantity: "20", provenance: "manual", sourceItemIds: [] }],
    needsReview: [],
    exchangeRate: {
      gelPerUsd: "2.6281",
      source: "National Bank of Georgia",
      retrievedAt: "2026-08-13T10:00:00.000Z",
      validFor: "2026-08-13",
    },
  });
}

class FakeStatement implements D1PreparedStatementLike {
  values: readonly unknown[] = [];
  constructor(private sql: string, private database: FakeD1) {}
  bind(...values: unknown[]) {
    this.values = values;
    return this;
  }
  async run() {
    if (this.sql.startsWith("INSERT INTO estimates")) {
      const [id, createdAt, schemaVersion, catalogVersion, locale, totalTetri, snapshotJson] = this.values;
      if (this.database.rows.has(String(id))) throw new Error("D1_ERROR: UNIQUE constraint failed: estimates.id");
      this.database.rows.set(String(id), { id, createdAt, schemaVersion, catalogVersion, locale, totalTetri, snapshotJson });
    }
    return { success: true };
  }
  async first<T>() {
    if (!this.sql.startsWith("SELECT snapshot_json")) return null;
    const row = this.database.rows.get(String(this.values[0]));
    return (row ? { snapshot_json: row.snapshotJson } : null) as T | null;
  }
}

class FakeD1 implements D1DatabaseLike {
  rows = new Map<string, Record<string, unknown>>();
  prepared: FakeStatement[] = [];
  batches: readonly D1PreparedStatementLike[][] = [];
  prepare(sql: string) {
    const statement = new FakeStatement(sql, this);
    this.prepared.push(statement);
    return statement;
  }
  async batch(statements: D1PreparedStatementLike[]) {
    this.batches = [...this.batches, statements];
    return Promise.all(statements.map((statement) => statement.run()));
  }
}

describe("immutable D1 estimate repository", () => {
  it("initializes separately prepared schema statements and optimizes SQLite", async () => {
    const db = new FakeD1();
    await initializeEstimateSchema(db);

    expect(db.batches).toHaveLength(1);
    expect(db.batches[0]).toHaveLength(ESTIMATE_SCHEMA_STATEMENTS.length);
    expect(db.prepared.map((statement) => (statement as unknown as { sql: string }).sql)).toHaveLength(ESTIMATE_SCHEMA_STATEMENTS.length + 1);
    expect(ESTIMATE_SCHEMA_STATEMENTS.every((sql) => sql.trim().replace(/;$/, "").includes(";") === false)).toBe(true);
  });

  it("binds one immutable insert and returns the same canonical snapshot", async () => {
    const db = new FakeD1();
    const repository = createEstimateRepository(db);
    const snapshot = storedSnapshot();

    await repository.insert(snapshot);
    expect(db.prepared).toHaveLength(1);
    expect(db.prepared[0].values).toEqual([
      snapshot.calculationId,
      snapshot.createdAt,
      snapshot.schemaVersion,
      snapshot.catalogVersion,
      snapshot.locale,
      snapshot.totalTetri,
      serializeEstimateSnapshot(snapshot),
    ]);

    db.prepared = [];
    expect(await repository.findById(snapshot.calculationId)).toEqual(snapshot);
    expect(db.prepared).toHaveLength(1);
    expect(db.prepared[0].values).toEqual([snapshot.calculationId]);
    expect("update" in repository).toBe(false);
  });

  it("reports duplicates without mutating the stored estimate and returns null for unknown IDs", async () => {
    const db = new FakeD1();
    const repository = createEstimateRepository(db);
    const snapshot = storedSnapshot();
    await repository.insert(snapshot);

    await expect(repository.insert({ ...snapshot, totalTetri: 1 })).rejects.toBeInstanceOf(EstimateAlreadyExistsError);
    expect(await repository.findById(snapshot.calculationId)).toEqual(snapshot);
    expect(await repository.findById("calc_missing")).toBeNull();
  });

  it("round-trips frozen heating metadata without recalculating it", async () => {
    const db = new FakeD1();
    const repository = createEstimateRepository(db);
    const snapshot = createEstimateSnapshot({
      calculationId: "calc_heat_repo",
      createdAt: "2026-08-14T10:00:00.000Z",
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [{ id: "bedroom", name: "", type: "bedroom", isWetRoom: false, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [{ scopeId: "bedroom", itemId: "HT-002", quantity: "1", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
    });

    await repository.insert(snapshot);
    expect((await repository.findById(snapshot.calculationId))?.lines[0].heating).toEqual({
      kind: "sections",
      roomArea: "10",
      coverageM2PerSection: "1.5",
      requiredSections: 7,
    });
  });
});
