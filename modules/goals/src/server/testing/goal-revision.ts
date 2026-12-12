import { defineCapability } from "@wellkin/core/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { goal } from "../schema.ts";

// Test only: changes a goal's row through a capability, so core's history trigger records it as
// a real change would be. Stands in for the edit and close capabilities until a test needs no
// more than the stored result.

export const reviseGoalInput = z.strictObject({
  id: z.uuid(),
  target: z.number().optional(),
  deadline: z.string().nullable().optional(),
  state: z.enum(["active", "closed"]).optional(),
  closingNote: z.string().nullable().optional(),
  closedAt: z.string().nullable().optional(),
});
export type GoalRevision = Omit<z.infer<typeof reviseGoalInput>, "id">;

export const reviseGoalForTest = defineCapability({
  id: "modules.goals.reviseGoalForTest",
  kind: "command",
  description: "Test only.",
  input: reviseGoalInput,
  output: z.object({}),
  async handler(ctx, { id, closedAt, ...fields }) {
    await ctx.db
      .update(goal)
      .set({
        ...fields,
        ...(closedAt === undefined
          ? {}
          : { closedAt: closedAt === null ? null : new Date(closedAt) }),
        version: sql`${goal.version} + 1`,
        updatedAt: ctx.clock.now(),
      })
      .where(eq(goal.id, id));
    return {};
  },
});
