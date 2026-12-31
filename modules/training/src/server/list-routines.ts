import { defineCapability } from "@wellkin/core/server";
import { eq, inArray, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { MAX_PRIVATE_ROUTINES } from "../routine/routine-document.ts";
import { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import { routineSummaryOutput } from "./routine-output.ts";
import { summariesOf, visibleRoutines } from "./routine-reads.ts";
import { MAX_SYSTEM_ROUTINES } from "./routine-writes.ts";
import { routine, routineFavourite } from "./schema.ts";

export const listRoutines = defineCapability({
  id: "modules.training.listRoutines",
  kind: "query",
  description: `List the routines the user can use: Wellkin's that are ready to use, and all the user's own, never retired ones unless includeRetired asks for the user's own; and beside them the user's favourites that are retired (marked by retiredAt) or Wellkin's not ready to use (marked by ready), to show among favourites only. Ordered by catalogue heading (full body, upper body, lower body, core and hips, cardio, mobility, mixed activities, then those that aren't ready), then by name. Unpaged: there are at most ${MAX_SYSTEM_ROUTINES} Wellkin routines and ${MAX_PRIVATE_ROUTINES} of the user's own. Listing a routine never means it is recommended or suitable.`,
  input: z.strictObject({
    includeRetired: z.boolean().optional().meta({
      description:
        "Also list the user's own retired routines, marked by retiredAt, to find one to restore. Retired Wellkin routines are listed only as favourites.",
    }),
  }),
  output: z.object({ items: z.array(routineSummaryOutput) }),
  async handler(ctx, { includeRetired = false }) {
    const favourites = await ctx.db
      .select({ id: routineFavourite.routineId })
      .from(routineFavourite)
      .where(eq(routineFavourite.userId, ctx.userId));
    const marked = new Set(favourites.map(({ id }) => id));
    const rows = await visibleRoutines(
      ctx,
      or(
        isNull(routine.retiredAt),
        inArray(routine.id, [...marked]),
        includeRetired ? eq(routine.ownerId, ctx.userId) : undefined,
      ),
    );
    const items = await summariesOf(ctx, rows);
    return {
      items: items.filter(
        ({ id, origin, ready }) => ready || origin === ExerciseOrigin.Private || marked.has(id),
      ),
    };
  },
});
