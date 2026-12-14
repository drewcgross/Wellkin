import type { Database } from "@wellkin/core/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { catalogueUnit } from "../catalogue.ts";
import { type CatalogueAssessment, catalogueDefinition, unitOf } from "./definitions.ts";
import { measure, measureDefinition } from "./schema.ts";

/**
 * Upserts the catalogue into the measure table, idempotently, on every migrate: a measure new to
 * the table gets its one definition, a quantity in its canonical unit or a scale with its bounds.
 * Rows are never deleted. Throws if a stored definition's unit differs from the catalogue's:
 * readings are stored in that unit, so changing it would silently reinterpret them.
 */
export async function syncMeasures(
  db: Database,
  measures: readonly CatalogueAssessment[],
): Promise<void> {
  if (measures.length === 0) return;
  await db.transaction(async (tx) => {
    // Definitions keep history, and every change is attributed: this one to the sync itself.
    await tx.execute(sql`
      SELECT
        set_config('wellkin.principal_kind', 'system', true),
        set_config('wellkin.principal_id', 'biometrics.sync-measures', true),
        set_config('wellkin.invocation_id', gen_random_uuid()::text, true),
        set_config('wellkin.correlation_id', gen_random_uuid()::text, true),
        set_config('wellkin.now', now()::text, true)
    `);
    const ids = measures.map(({ id }) => id);
    await tx
      .insert(measure)
      .values(ids.map((id) => ({ id })))
      .onConflictDoNothing();
    const stored = await tx
      .select()
      .from(measureDefinition)
      .where(
        and(
          inArray(measureDefinition.measureId, ids),
          eq(measureDefinition.current, true),
          isNull(measureDefinition.deletedAt),
        ),
      );
    for (const row of stored) {
      const entry = measures.find(({ id }) => id === row.measureId);
      const expected = entry && catalogueUnit(entry);
      if (unitOf(row) !== expected) {
        throw new Error(
          `Measure ${row.measureId} is stored in ${unitOf(row)} but the catalogue says ${expected}. A canonical unit never changes; give the measure a new id.`,
        );
      }
    }
    const defined = new Set(stored.map(({ measureId }) => measureId));
    const undefinedMeasures = measures.filter(({ id }) => !defined.has(id));
    if (undefinedMeasures.length === 0) return;
    await tx.insert(measureDefinition).values(
      undefinedMeasures.map((entry) => ({
        id: sql`uuidv7()`,
        measureId: entry.id,
        ...catalogueDefinition(entry),
        current: true,
        // A migrate has no injected clock; the definition is created when the deployment migrates.
        createdAt: sql`now()`,
        updatedAt: sql`now()`,
      })),
    );
  });
}
