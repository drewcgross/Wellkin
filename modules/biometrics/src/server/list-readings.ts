import {
  decodeCursor,
  defineCapability,
  listInputFields,
  listOutput,
  pageOf,
  pageSize,
} from "@wellkin/core/server";
import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { readingFrom, readingOutput } from "./reading.ts";
import { reading } from "./schema.ts";

/** `modules.biometrics.listReadings`, over the catalogue as configured for this deployment. */
export function listReadings(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((definition) => [definition.id, definition]));

  return defineCapability({
    id: "modules.biometrics.listReadings",
    kind: "query",
    description:
      "List the user's readings of one measure, newest first (by when taken, then id), optionally only those taken from `from` (inclusive) to `to` (exclusive). Values are in the measure's canonical unit. Deleted readings are excluded. Paged: pass `nextCursor` back as `cursor`; `limit: 1` gives the latest reading.",
    input: z.strictObject({
      measure: z
        .enum(measures.map(({ id }) => id))
        .meta({ description: "The measure id, e.g. `weight`." }),
      ...listInputFields,
    }),
    output: listOutput(readingOutput),
    async handler(ctx, { measure, from, to, cursor, limit }) {
      const definition = byId.get(measure);
      if (!definition)
        throw new Error(`Measure ${measure} passed validation but is not configured`);
      const after = cursor === undefined ? undefined : decodeCursor(cursor);
      const size = pageSize(limit);
      const rows = await ctx.db
        .select()
        .from(reading)
        .where(
          and(
            eq(reading.userId, ctx.userId),
            eq(reading.measureId, measure),
            isNull(reading.deletedAt),
            from === undefined ? undefined : gte(reading.takenAt, new Date(from)),
            to === undefined ? undefined : lt(reading.takenAt, new Date(to)),
            after === undefined
              ? undefined
              : sql`(${reading.takenAt}, ${reading.id}) < (${after.sortKey}::timestamptz, ${after.id}::uuid)`,
          ),
        )
        .orderBy(desc(reading.takenAt), desc(reading.id))
        .limit(size + 1);
      const page = pageOf(rows, size, (row) => ({
        sortKey: row.takenAt.toISOString(),
        id: row.id,
      }));
      return {
        items: page.items.map((row) => readingFrom(row, definition.canonicalUnit)),
        nextCursor: page.nextCursor,
      };
    },
  });
}
