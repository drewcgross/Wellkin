import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { GoalState } from "../goal-terms.ts";
import type { GoalRow } from "./goal.ts";
import { failOnViolations, GoalRule } from "./rules.ts";
import { goal } from "./schema.ts";

// How the capabilities that read or change one existing goal find it and keep its version.

/** The input fields naming one goal, for the capabilities that read or change it. */
export const goalId = z.uuid().meta({ description: "The goal's id." });
export const expectedVersion = z.number().int().positive().meta({
  description: "The goal's `version` as last read; a stale one fails with conflict.",
});

/**
 * The user's goal `id`, or `not_found`: a goal that does not exist and another user's are hidden
 * alike, so the answer never reveals which.
 */
export async function findOwnGoal(ctx: CapabilityContext<"user">, id: string): Promise<GoalRow> {
  const [row] = await ctx.db
    .select()
    .from(goal)
    .where(and(eq(goal.id, id), eq(goal.userId, ctx.userId)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such goal", { id });
  return row;
}

function staleVersion(currentVersion: number) {
  return new CapabilityError(ErrorCode.Conflict, "The goal changed since expectedVersion", {
    currentVersion,
  });
}

/**
 * The goal as the caller last read it, still open to change: `conflict` unless it is at the
 * version they read, then `rule_violation` on `state` once closed, as closed goals are read-only.
 */
export function assertChangeable(row: GoalRow, expected: number): void {
  if (row.version !== expected) throw staleVersion(row.version);
  if (row.state === GoalState.Closed) failOnViolations([{ field: "state", rule: GoalRule.Closed }]);
}

export type GoalChanges = Partial<
  Pick<GoalRow, "target" | "deadline" | "state" | "closingNote" | "closedAt">
>;

/**
 * Writes `changes` to `row` as its next version, stamped now. Guarded on the version, so a
 * concurrent change that won the race since `row` was read fails this one with `conflict`.
 */
export async function writeNextVersion(
  ctx: CapabilityContext<"user">,
  row: GoalRow,
  changes: GoalChanges,
): Promise<GoalRow> {
  const [updated] = await ctx.db
    .update(goal)
    .set({ ...changes, version: sql`${goal.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(goal.id, row.id), eq(goal.version, row.version)))
    .returning();
  if (!updated) throw staleVersion(row.version + 1);
  return updated;
}
