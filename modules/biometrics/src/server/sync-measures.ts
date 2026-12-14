import type { Database } from "@wellkin/core/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { AnyCatalogueMeasure } from "../catalogue.ts";
import { measure, measureDefinition, ValueType } from "./schema.ts";

/**
 * Upserts the catalogue into the measure table, idempotently, on every migrate: a measure new to
 * the table gets its one definition, a quantity in its canonical unit. Rows are never deleted.
 * Throws if a stored definition's canonical unit differs from the catalogue's: readings are stored
 * in that unit, so changing it would silently reinterpret them.
 */
export async function syncMeasures(
  db: Database,
  measures: readonly Pick<AnyCatalogueMeasure, "id" | "canonicalUnit">[],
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
      .select({ measureId: measureDefinition.measureId, unit: measureDefinition.canonicalUnit })
      .from(measureDefinition)
      .where(
        and(
          inArray(measureDefinition.measureId, ids),
          eq(measureDefinition.current, true),
          isNull(measureDefinition.deletedAt),
        ),
      );
    for (const row of stored) {
      const expected = measures.find(({ id }) => id === row.measureId)?.canonicalUnit;
      if (row.unit !== expected) {
        throw new Error(
          `Measure ${row.measureId} is stored in ${row.unit} but the catalogue says ${expected}. A canonical unit never changes; give the measure a new id.`,
        );
      }
    }
    const defined = new Set(stored.map(({ measureId }) => measureId));
    const undefinedMeasures = measures.filter(({ id }) => !defined.has(id));
    if (undefinedMeasures.length === 0) return;
    await tx.insert(measureDefinition).values(
      undefinedMeasures.map(({ id, canonicalUnit }) => ({
        id: sql`uuidv7()`,
        measureId: id,
        valueType: ValueType.Quantity,
        canonicalUnit,
        current: true,
        // A migrate has no injected clock; the definition is created when the deployment migrates.
        createdAt: sql`now()`,
        updatedAt: sql`now()`,
      })),
    );
  });
}
