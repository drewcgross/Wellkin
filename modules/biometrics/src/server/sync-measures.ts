import type { Database } from "@wellkin/core/server";
import { inArray } from "drizzle-orm";
import type { AnyMeasureDefinition } from "../catalogue.ts";
import { measure } from "./schema.ts";

/**
 * Upserts the catalogue into the measure lookup table, idempotently, on every migrate. Rows are
 * never deleted. Throws if a stored canonical unit differs from the catalogue's: readings are
 * stored in that unit, so changing it would silently reinterpret them.
 */
export async function syncMeasures(
  db: Database,
  measures: readonly Pick<AnyMeasureDefinition, "id" | "canonicalUnit">[],
): Promise<void> {
  if (measures.length === 0) return;
  await db.transaction(async (tx) => {
    await tx
      .insert(measure)
      .values(measures.map(({ id, canonicalUnit }) => ({ id, canonicalUnit })))
      .onConflictDoNothing();
    const stored = await tx
      .select()
      .from(measure)
      .where(
        inArray(
          measure.id,
          measures.map(({ id }) => id),
        ),
      );
    for (const row of stored) {
      const expected = measures.find(({ id }) => id === row.id)?.canonicalUnit;
      if (row.canonicalUnit !== expected) {
        throw new Error(
          `Measure ${row.id} is stored in ${row.canonicalUnit} but the catalogue says ${expected}. A canonical unit never changes; give the measure a new id.`,
        );
      }
    }
  });
}
