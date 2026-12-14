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
import { GoalState } from "../goal-terms.ts";
import { goalOutput } from "./goal.ts";
import { goalsWithFacts } from "./goal-facts.ts";
import { goal } from "./schema.ts";

export const listGoals = defineCapability({
  id: "modules.goals.listGoals",
  kind: "query",
  description:
    "List the user's goals in one state (`active` or `closed`), newest first (by when started, then id), optionally only those started from `from` (inclusive) to `to` (exclusive). Each goal carries its derived progress: the metric's current value and when it was taken, the remaining difference or met with the date first met, and whether the deadline has passed. Paged: pass `nextCursor` back as `cursor`.",
  input: z.strictObject({
    state: z.enum(Object.values(GoalState)).meta({ description: "`active` or `closed`." }),
    ...listInputFields,
  }),
  output: listOutput(goalOutput),
  async handler(ctx, { state, from, to, cursor, limit }) {
    const after = cursor === undefined ? undefined : decodeCursor(cursor);
    const size = pageSize(limit);
    const rows = await ctx.db
      .select()
      .from(goal)
      .where(
        and(
          eq(goal.userId, ctx.userId),
          eq(goal.state, state),
          from === undefined ? undefined : gte(goal.createdAt, new Date(from)),
          to === undefined ? undefined : lt(goal.createdAt, new Date(to)),
          after === undefined
            ? undefined
            : sql`(${goal.createdAt}, ${goal.id}) < (${after.sortKey}::timestamptz, ${after.id}::uuid)`,
        ),
      )
      .orderBy(desc(goal.createdAt), desc(goal.id))
      .limit(size + 1);
    const page = pageOf(rows, size, (row) => ({
      sortKey: row.createdAt.toISOString(),
      id: row.id,
    }));
    return { items: await goalsWithFacts(ctx, page.items), nextCursor: page.nextCursor };
  },
});
