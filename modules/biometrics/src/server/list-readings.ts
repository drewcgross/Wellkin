import {
  decodeCursor,
  defineCapability,
  listInputFields,
  listOutput,
  pageOf,
  pageSize,
} from "@wellkin/core/server";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { usableMeasure } from "./measures.ts";
import { readingFrom, readingOutput, selectReadings } from "./reading.ts";
import { reading, recording } from "./schema.ts";

/** `modules.biometrics.listReadings`, over the catalogue as configured for this deployment. */
export function listReadings(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.listReadings",
    kind: "query",
    description:
      "List the user's readings of one measure, newest first (by when their recording was collected, then id), optionally only those collected from `from` (inclusive) to `to` (exclusive). Each carries the definition it was assessed under, its value in that definition's canonical unit, and its recording's time and note. Deleted readings are excluded. Paged: pass `nextCursor` back as `cursor`; `limit: 1` gives the latest reading. Fails with invalid_input on `measure` for a measure that does not exist or is another user's.",
    input: z.strictObject({
      measure: z.string().meta({
        description: "The measure id: a standard one (e.g. `weight`) or one of the user's own.",
      }),
      ...listInputFields,
    }),
    output: listOutput(readingOutput),
    async handler(ctx, { measure, from, to, cursor, limit }) {
      await usableMeasure(ctx, measures, measure, ["measure"]);
      const after = cursor === undefined ? undefined : decodeCursor(cursor);
      const size = pageSize(limit);
      const rows = await selectReadings(
        ctx,
        and(
          eq(reading.measureId, measure),
          from === undefined ? undefined : gte(recording.takenAt, new Date(from)),
          to === undefined ? undefined : lt(recording.takenAt, new Date(to)),
          after === undefined
            ? undefined
            : sql`(${recording.takenAt}, ${reading.id}) < (${after.sortKey}::timestamptz, ${after.id}::uuid)`,
        ),
      )
        .orderBy(desc(recording.takenAt), desc(reading.id))
        .limit(size + 1);
      const page = pageOf(rows, size, (row) => ({
        sortKey: row.recording.takenAt.toISOString(),
        id: row.reading.id,
      }));
      return { items: page.items.map(readingFrom), nextCursor: page.nextCursor };
    },
  });
}
