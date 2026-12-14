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
import { recordingOutput, recordingsFrom } from "./recording.ts";
import { recording } from "./schema.ts";

/** `modules.biometrics.listRecordings`. */
export const listRecordings = defineCapability({
  id: "modules.biometrics.listRecordings",
  kind: "query",
  description:
    "List the user's recordings, newest first (by when they were collected, then id), optionally only those collected from `from` (inclusive) to `to` (exclusive). Each carries its time, note and live readings, with values in their definitions' canonical units. Deleted recordings, and so those whose readings were all deleted, are excluded. Paged: pass `nextCursor` back as `cursor`.",
  input: z.strictObject(listInputFields),
  output: listOutput(recordingOutput),
  async handler(ctx, { from, to, cursor, limit }) {
    const after = cursor === undefined ? undefined : decodeCursor(cursor);
    const size = pageSize(limit);
    const rows = await ctx.db
      .select()
      .from(recording)
      .where(
        and(
          eq(recording.userId, ctx.userId),
          isNull(recording.deletedAt),
          from === undefined ? undefined : gte(recording.takenAt, new Date(from)),
          to === undefined ? undefined : lt(recording.takenAt, new Date(to)),
          after === undefined
            ? undefined
            : sql`(${recording.takenAt}, ${recording.id}) < (${after.sortKey}::timestamptz, ${after.id}::uuid)`,
        ),
      )
      .orderBy(desc(recording.takenAt), desc(recording.id))
      .limit(size + 1);
    const page = pageOf(rows, size, (row) => ({
      sortKey: row.takenAt.toISOString(),
      id: row.id,
    }));
    return { items: await recordingsFrom(ctx, page.items), nextCursor: page.nextCursor };
  },
});
