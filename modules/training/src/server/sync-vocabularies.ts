import type { Database } from "@wellkin/core/server";
import { sql } from "drizzle-orm";
import type { MuscleGroup } from "../vocabulary/muscle-groups.ts";
import { canonicalUnitOf, type PerformanceField } from "../vocabulary/performance-fields.ts";
import { muscleGroup, performanceField } from "./schema.ts";
import { asSystem } from "./system-writes.ts";

export interface CodeVocabularies {
  muscleGroups: readonly MuscleGroup[];
  performanceFields: readonly PerformanceField[];
}

/**
 * Syncs the code vocabularies into their tables, idempotently, on every migrate: a group or field
 * new to the table is stored, and each one's retired mark follows the code. Rows are never
 * deleted. Throws, storing nothing, if a stored field's value type or canonical unit differs from
 * the code's: values are stored that way, so changing it would silently reinterpret them.
 */
export async function syncVocabularies(db: Database, code: CodeVocabularies): Promise<void> {
  await asSystem(db, "training.sync-vocabularies", async (tx) => {
    const fields = code.performanceFields.map((field) => ({
      id: field.id,
      valueType: field.valueType,
      canonicalUnit: canonicalUnitOf(field),
      retired: field.retired,
    }));
    const stored = await tx.select().from(performanceField);
    for (const row of stored) {
      const field = fields.find(({ id }) => id === row.id);
      if (!field) continue;
      if (row.valueType !== field.valueType) {
        throw new Error(
          `Performance field ${row.id} is stored as ${row.valueType} but the catalogue says ${field.valueType}. A field's values never change meaning; give it a new id.`,
        );
      }
      if (row.canonicalUnit !== field.canonicalUnit) {
        throw new Error(
          `Performance field ${row.id} is stored in ${row.canonicalUnit} but the catalogue says ${field.canonicalUnit}. A canonical unit never changes; give the field a new id.`,
        );
      }
    }
    if (fields.length > 0) {
      await tx
        .insert(performanceField)
        .values(fields)
        .onConflictDoUpdate({
          target: performanceField.id,
          set: { retired: sql`excluded.retired` },
        });
    }
    if (code.muscleGroups.length > 0) {
      await tx
        .insert(muscleGroup)
        .values(code.muscleGroups.map(({ id, retired }) => ({ id, retired })))
        .onConflictDoUpdate({ target: muscleGroup.id, set: { retired: sql`excluded.retired` } });
    }
  });
}
