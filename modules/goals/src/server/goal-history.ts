import { defineCapability } from "@wellkin/core/server";
import { asc, eq } from "drizzle-orm";
import { bigint, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { z } from "zod";
import { GoalState } from "../goal-terms.ts";
import { findOwnGoal, goalId } from "./goal-store.ts";

/**
 * The columns of `goal_history` this read needs. Core's `enable_history` creates the table, so
 * it is declared here rather than in `schema.ts`, which drizzle-kit would try to create it from.
 * Unqualified: the dispatcher scopes the handler to `mod_goals`.
 */
const historyTable = pgTable("goal_history", {
  historyId: bigint("history_id", { mode: "number" }).notNull(),
  entityId: uuid("entity_id").notNull(),
  op: text("op").notNull(),
  snapshot: jsonb("snapshot").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull(),
});

/** The fields of a goal's row snapshot the timeline describes (snake_case, as stored). */
const snapshot = z.object({
  target: z.number(),
  target_unit: z.string(),
  deadline: z.string().nullable(),
  state: z.enum(Object.values(GoalState)),
  closing_note: z.string().nullable(),
});
type Snapshot = z.infer<typeof snapshot>;

const quantity = z.object({ value: z.number(), unit: z.string() });
const instant = z.string().meta({ description: "When it happened: an ISO UTC instant." });
const date = z
  .string()
  .nullable()
  .meta({ description: "A calendar date (YYYY-MM-DD) in the user's timezone; null for none." });

const goalEvent = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("created"), at: instant, target: quantity, deadline: date }),
  z.object({ kind: z.literal("target_changed"), at: instant, from: quantity, to: quantity }),
  z.object({ kind: z.literal("deadline_changed"), at: instant, from: date, to: date }),
  z.object({ kind: z.literal("closed"), at: instant, note: z.string().nullable() }),
]);
type GoalEvent = z.infer<typeof goalEvent>;

export const goalHistory = defineCapability({
  id: "modules.goals.goalHistory",
  kind: "query",
  description:
    "Return how one of the user's goals evolved, newest first: when it was created (with its target and deadline then), each change of target or deadline from → to, and when it was closed (with the closing note). Targets are in the unit the goal was set in. Readable while the metric's module is unavailable. Fails with not_found if there is no such goal.",
  input: z.strictObject({ id: goalId }),
  output: z.object({ items: z.array(goalEvent) }),
  async handler(ctx, { id }) {
    await findOwnGoal(ctx, id);
    // Unbounded by design: a goal's history grows only by its owner's own edits, one row each.
    const rows = await ctx.db
      .select()
      .from(historyTable)
      .where(eq(historyTable.entityId, id))
      .orderBy(asc(historyTable.historyId));
    const events: GoalEvent[] = [];
    let previous: Snapshot | null = null;
    for (const row of rows) {
      const current = snapshot.parse(row.snapshot);
      events.push(...eventsBetween(previous, current, row.changedAt.toISOString()));
      previous = current;
    }
    return { items: events.toReversed() };
  },
});

/** What changed from `before` (null: nothing yet) to `after`. */
function eventsBetween(before: Snapshot | null, after: Snapshot, at: string): GoalEvent[] {
  const target = (row: Snapshot) => ({ value: row.target, unit: row.target_unit });
  if (before === null) {
    return [{ kind: "created", at, target: target(after), deadline: after.deadline }];
  }
  // Oldest first, as the caller reverses the whole list: closing tops a change made with it.
  const events: GoalEvent[] = [];
  if (before.deadline !== after.deadline) {
    events.push({ kind: "deadline_changed", at, from: before.deadline, to: after.deadline });
  }
  if (before.target !== after.target || before.target_unit !== after.target_unit) {
    events.push({ kind: "target_changed", at, from: target(before), to: target(after) });
  }
  if (before.state !== after.state && after.state === GoalState.Closed) {
    events.push({ kind: "closed", at, note: after.closing_note });
  }
  return events;
}
