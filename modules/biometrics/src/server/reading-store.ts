import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import type { ReadingRow } from "./reading.ts";
import { reading } from "./schema.ts";

// How the capabilities that read or change one existing reading find it and keep its version.

/** The input fields naming one reading, for the capabilities that read or change it. */
export const readingId = z.uuid().meta({ description: "The reading's id." });
export const expectedVersion = z.number().int().positive().meta({
  description: "The reading's `version` as last read; a stale one fails with conflict.",
});

/**
 * The user's reading `id` with its measure as configured, or `not_found`: a reading that does not
 * exist, is another user's, is deleted, or is of a measure no longer in the catalogue is hidden
 * alike, so the answer never reveals which.
 */
export async function findOwnReading(
  ctx: CapabilityContext<"user">,
  id: string,
  byId: ReadonlyMap<string, ConfiguredMeasure>,
): Promise<{ row: ReadingRow; definition: ConfiguredMeasure }> {
  const [row] = await ctx.db
    .select()
    .from(reading)
    .where(and(eq(reading.id, id), eq(reading.userId, ctx.userId), isNull(reading.deletedAt)));
  const definition = row && byId.get(row.measureId);
  if (!row || !definition) {
    throw new CapabilityError(ErrorCode.NotFound, "No such reading", { id });
  }
  return { row, definition };
}

function staleVersion(currentVersion: number) {
  return new CapabilityError(ErrorCode.Conflict, "The reading changed since expectedVersion", {
    currentVersion,
  });
}

/** Fails with `conflict` unless `row` is still at the version the caller last read. */
export function assertVersion(row: ReadingRow, expected: number): void {
  if (row.version !== expected) throw staleVersion(row.version);
}

export type ReadingChanges = Partial<
  Pick<ReadingRow, "value" | "enteredValue" | "enteredUnit" | "takenAt" | "note" | "deletedAt">
>;

/**
 * Writes `changes` to `row` as its next version, stamped now. Guarded on the version, so a
 * concurrent change that won the race since `row` was read fails this one with `conflict`.
 */
export async function writeNextVersion(
  ctx: CapabilityContext<"user">,
  row: ReadingRow,
  changes: ReadingChanges,
): Promise<ReadingRow> {
  const [updated] = await ctx.db
    .update(reading)
    .set({ ...changes, version: sql`${reading.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(reading.id, row.id), eq(reading.version, row.version), isNull(reading.deletedAt)))
    .returning();
  if (!updated) throw staleVersion(row.version + 1);
  return updated;
}
