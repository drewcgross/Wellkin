import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion as assertRecordVersion,
  type CapabilityContext,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { type UsableMeasurement, usableMeasurements } from "./measurements.ts";
import { type ReadingInContext, type ReadingRow, selectReadings } from "./reading.ts";
import { reading } from "./schema.ts";

// How the capabilities that read or change one existing reading find it and keep its version.

/** The input fields naming one reading, for the capabilities that read or change it. */
export const readingId = z.uuid().meta({ description: "The reading's id." });
export const expectedVersion = expectedVersionField("reading");

/**
 * The user's reading `id` in context, with its measurement, or `not_found`: a reading that does not
 * exist, is another user's, is deleted, or is of a measurement no longer in the catalogue is hidden
 * alike, so the answer never reveals which.
 */
export async function findOwnReading(
  ctx: CapabilityContext<"user">,
  id: string,
  catalogue: readonly ConfiguredMeasurement[],
): Promise<ReadingInContext & { measurement: UsableMeasurement }> {
  const [found] = await selectReadings(ctx, eq(reading.id, id));
  const measurementId = found?.reading.measurementId;
  const measurement =
    measurementId === undefined
      ? undefined
      : (await usableMeasurements(ctx, catalogue, [measurementId])).get(measurementId);
  if (!found || !measurement) {
    throw new CapabilityError(ErrorCode.NotFound, "No such reading", { id });
  }
  return { ...found, measurement };
}

/** Fails with `conflict` unless `row` is still at the version it was last read at. */
export function assertVersion(row: ReadingRow, expected: number): void {
  assertRecordVersion("reading", row, expected);
}

export type ReadingChanges = Partial<
  Pick<ReadingRow, "value" | "enteredValue" | "enteredUnit" | "deletedAt">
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
  if (!updated) throw staleVersion("reading", row.version + 1);
  return updated;
}
