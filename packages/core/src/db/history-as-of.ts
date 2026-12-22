import { sql } from "drizzle-orm";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { Queryable } from "./database.ts";

/**
 * The row `entityId` of history-enabled `table` as it was at `at` (ADR 0013): the latest history
 * snapshot changed at or before `at`, as stored (snake_case columns, timestamps as ISO strings,
 * in the shape the row had when it was written). Null when the row didn't exist yet, or had been
 * deleted, at `at`. The caller decides which time applies, and whether the row may be read now:
 * the snapshot says nothing of what has happened since.
 *
 * Served by the `(entity_id, changed_at)` index `core.index_history_by_time` adds.
 */
export async function snapshotAsOf(
  db: Queryable,
  table: PgTable,
  entityId: string,
  at: Date,
): Promise<Record<string, unknown> | null> {
  const { schema, name } = getTableConfig(table);
  const history = schema
    ? sql`${sql.identifier(schema)}.${sql.identifier(`${name}_history`)}`
    : sql.identifier(`${name}_history`);
  const { rows } = await db.execute<{ op: string; snapshot: Record<string, unknown> }>(
    sql`SELECT op, snapshot FROM ${history}
      WHERE entity_id = ${entityId} AND changed_at <= ${at.toISOString()}
      ORDER BY changed_at DESC, history_id DESC
      LIMIT 1`,
  );
  const [latest] = rows;
  return latest === undefined || latest.op === "delete" ? null : latest.snapshot;
}
