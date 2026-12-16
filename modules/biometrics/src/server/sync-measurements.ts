import type { Database } from "@wellkin/core/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { catalogueUnit } from "../catalogue.ts";
import { type CatalogueAssessment, catalogueDefinition, unitOf } from "./definitions.ts";
import { measurement, measurementDefinition } from "./schema.ts";

/**
 * Upserts the catalogue into the measurement table, idempotently, on every migrate: a measurement new to
 * the table gets its one definition, a quantity in its canonical unit or a scale with its bounds.
 * Rows are never deleted. Throws if a stored definition's unit differs from the catalogue's:
 * readings are stored in that unit, so changing it would silently reinterpret them.
 */
export async function syncMeasurements(
  db: Database,
  measurements: readonly CatalogueAssessment[],
): Promise<void> {
  if (measurements.length === 0) return;
  await db.transaction(async (tx) => {
    // Definitions keep history, and every change is attributed: this one to the sync itself.
    await tx.execute(sql`
      SELECT
        set_config('wellkin.principal_kind', 'system', true),
        set_config('wellkin.principal_id', 'biometrics.sync-measurements', true),
        set_config('wellkin.invocation_id', gen_random_uuid()::text, true),
        set_config('wellkin.correlation_id', gen_random_uuid()::text, true),
        set_config('wellkin.now', now()::text, true)
    `);
    const ids = measurements.map(({ id }) => id);
    await tx
      .insert(measurement)
      .values(ids.map((id) => ({ id })))
      .onConflictDoNothing();
    const stored = await tx
      .select()
      .from(measurementDefinition)
      .where(
        and(
          inArray(measurementDefinition.measurementId, ids),
          eq(measurementDefinition.current, true),
          isNull(measurementDefinition.deletedAt),
        ),
      );
    for (const row of stored) {
      const entry = measurements.find(({ id }) => id === row.measurementId);
      const expected = entry && catalogueUnit(entry);
      if (unitOf(row) !== expected) {
        throw new Error(
          `Measurement ${row.measurementId} is stored in ${unitOf(row)} but the catalogue says ${expected}. A canonical unit never changes; give the measurement a new id.`,
        );
      }
    }
    const defined = new Set(stored.map(({ measurementId }) => measurementId));
    const undefinedMeasurements = measurements.filter(({ id }) => !defined.has(id));
    if (undefinedMeasurements.length === 0) return;
    await tx.insert(measurementDefinition).values(
      undefinedMeasurements.map((entry) => ({
        id: sql`uuidv7()`,
        measurementId: entry.id,
        ...catalogueDefinition(entry),
        current: true,
        // A migrate has no injected clock; the definition is created when the deployment migrates.
        createdAt: sql`now()`,
        updatedAt: sql`now()`,
      })),
    );
  });
}
