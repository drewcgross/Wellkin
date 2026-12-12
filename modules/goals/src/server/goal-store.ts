import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { GoalRow } from "./goal.ts";
import { goal } from "./schema.ts";

// How the capabilities that read or change one existing goal find it.

/** The input field naming one goal. */
export const goalId = z.uuid().meta({ description: "The goal's id." });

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
