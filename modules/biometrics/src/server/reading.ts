import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, isNull, type SQL } from "drizzle-orm";
import { z } from "zod";
import { type DefinitionRow, unitOf } from "./definitions.ts";
import { measurementDefinition, reading, recording } from "./schema.ts";

/**
 * A reading as capabilities return it: the value in its definition's canonical unit, as stored,
 * with its recording's time and note.
 */
export const readingOutput = z.object({
  id: z.string(),
  measurement: z.string().meta({ description: "The measurement id, e.g. `weight`." }),
  definition: z
    .string()
    .meta({ description: "The id of the measurement definition the reading was assessed under." }),
  recording: z.object({ id: z.string(), version: z.number().int() }).meta({
    description:
      "The recording the reading belongs to, with the version to pass back as `expectedVersion` to correct its time or note.",
  }),
  value: z.object({ value: z.number(), unit: z.string() }).meta({
    description: "In the definition's canonical unit, exactly as stored (never rounded).",
  }),
  takenAt: z.string().meta({ description: "ISO UTC instant its recording was collected at." }),
  note: z.string().nullable().meta({ description: "Its recording's note." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ReadingOutput = z.infer<typeof readingOutput>;

export type ReadingRow = typeof reading.$inferSelect;
export type RecordingRow = typeof recording.$inferSelect;

/** A reading with what its output needs from its recording and definition. */
export interface ReadingInContext {
  reading: ReadingRow;
  recording: Pick<RecordingRow, "id" | "takenAt" | "note" | "version">;
  definition: DefinitionRow;
}

export function readingFrom({ reading: row, recording: of, definition }: ReadingInContext) {
  return {
    id: row.id,
    measurement: row.measurementId,
    definition: row.definitionId,
    recording: { id: of.id, version: of.version },
    value: { value: row.value, unit: unitOf(definition) },
    takenAt: of.takenAt.toISOString(),
    note: of.note,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  } satisfies ReadingOutput;
}

/**
 * The user's live readings matching `where`, each with its recording and definition. Each use
 * orders and bounds them; a live reading's recording is always live.
 */
export function selectReadings(ctx: CapabilityContext<"user">, where?: SQL) {
  return ctx.db
    .select({
      reading,
      recording: {
        id: recording.id,
        takenAt: recording.takenAt,
        note: recording.note,
        version: recording.version,
      },
      definition: measurementDefinition,
    })
    .from(reading)
    .innerJoin(recording, eq(recording.id, reading.recordingId))
    .innerJoin(measurementDefinition, eq(measurementDefinition.id, reading.definitionId))
    .where(and(eq(reading.userId, ctx.userId), isNull(reading.deletedAt), where))
    .$dynamic();
}
