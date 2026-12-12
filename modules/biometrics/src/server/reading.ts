import { z } from "zod";
import type { reading } from "./schema.ts";

/** A reading as capabilities return it: the value in the measure's canonical unit, as stored. */
export const readingOutput = z.object({
  id: z.string(),
  measure: z.string().meta({ description: "The measure id, e.g. `weight`." }),
  value: z
    .object({ value: z.number(), unit: z.string() })
    .meta({ description: "In the measure's canonical unit, exactly as stored (never rounded)." }),
  takenAt: z.string().meta({ description: "ISO UTC instant the reading was taken at." }),
  note: z.string().nullable(),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ReadingOutput = z.infer<typeof readingOutput>;

export type ReadingRow = typeof reading.$inferSelect;

export function readingFrom(row: ReadingRow, canonicalUnit: string): ReadingOutput {
  return {
    id: row.id,
    measure: row.measureId,
    value: { value: row.value, unit: canonicalUnit },
    takenAt: row.takenAt.toISOString(),
    note: row.note,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
