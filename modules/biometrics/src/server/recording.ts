import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion as assertRecordVersion,
  type CapabilityContext,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { readingFrom, readingOutput, type RecordingRow, selectReadings } from "./reading.ts";
import { reading, recording } from "./schema.ts";

// What the capabilities that return, find or change one recording share.

/** A recording as capabilities return it, with its live readings. */
export const recordingOutput = z.object({
  id: z.string(),
  takenAt: z.string().meta({ description: "ISO UTC instant its readings were collected at." }),
  note: z.string().nullable(),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
  createdAt: z.string(),
  updatedAt: z.string(),
  readings: z.array(readingOutput).meta({ description: "Its live readings, oldest id first." }),
});
export type RecordingOutput = z.infer<typeof recordingOutput>;

export const recordingId = z.uuid().meta({ description: "The recording's id." });
export const expectedRecordingVersion = expectedVersionField("recording");

/** `row` as capabilities return it, with its live readings. */
export async function recordingFrom(
  ctx: CapabilityContext<"user">,
  row: RecordingRow,
): Promise<RecordingOutput> {
  const [output] = await recordingsFrom(ctx, [row]);
  return output!;
}

/** `rows` as capabilities return them, in the same order, each with its live readings. */
export async function recordingsFrom(
  ctx: CapabilityContext<"user">,
  rows: readonly RecordingRow[],
): Promise<RecordingOutput[]> {
  if (rows.length === 0) return [];
  // One query for every row's readings, not one per row.
  const readings = await selectReadings(
    ctx,
    inArray(
      reading.recordingId,
      rows.map(({ id }) => id),
    ),
  ).orderBy(asc(reading.id));
  return rows.map((row) => ({
    id: row.id,
    takenAt: row.takenAt.toISOString(),
    note: row.note,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    readings: readings.filter(({ recording: of }) => of.id === row.id).map(readingFrom),
  }));
}

/**
 * The user's live recording `id`, or `not_found`: one that does not exist, is another user's or
 * is deleted is hidden alike, so the answer never reveals which.
 */
export async function findOwnRecording(
  ctx: CapabilityContext<"user">,
  id: string,
): Promise<RecordingRow> {
  const [row] = await ctx.db
    .select()
    .from(recording)
    .where(
      and(eq(recording.id, id), eq(recording.userId, ctx.userId), isNull(recording.deletedAt)),
    );
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such recording", { id });
  return row;
}

/** Fails with `conflict` unless `row` is still at the version the caller last read. */
export function assertRecordingVersion(row: RecordingRow, expected: number): void {
  assertRecordVersion("recording", row, expected);
}

export type RecordingChanges = Partial<Pick<RecordingRow, "takenAt" | "note" | "deletedAt">>;

/**
 * Writes `changes` to `row` as its next version, stamped now. Guarded on the version, so a
 * concurrent change that won the race since `row` was read fails this one with `conflict`.
 */
export async function writeNextRecordingVersion(
  ctx: CapabilityContext<"user">,
  row: RecordingRow,
  changes: RecordingChanges,
): Promise<RecordingRow> {
  const [updated] = await ctx.db
    .update(recording)
    .set({ ...changes, version: sql`${recording.version} + 1`, updatedAt: ctx.clock.now() })
    .where(
      and(
        eq(recording.id, row.id),
        eq(recording.version, row.version),
        isNull(recording.deletedAt),
      ),
    )
    .returning();
  if (!updated) throw staleVersion("recording", row.version + 1);
  return updated;
}
