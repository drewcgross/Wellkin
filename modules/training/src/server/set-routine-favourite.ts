import { defineCapability } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { findVisibleRoutine } from "./routine-reads.ts";
import { routineFavourite } from "./schema.ts";

const routineId = z.uuid().meta({ description: "The routine's id." });

export const setRoutineFavourite = defineCapability({
  id: "modules.training.setRoutineFavourite",
  kind: "command",
  description:
    "Mark or unmark a routine as one of the user's favourites: a Wellkin routine or one of their own, retired and not ready ones included. Favourites are private to the user, and the routine itself never changes. Marking one already marked, or unmarking one that isn't, changes nothing. The last choice made wins: there is no expectedVersion. Returns whether it is now a favourite. Fails with not_found if there is no such routine or it is another user's.",
  input: z.strictObject({
    routine: routineId,
    favourite: z.boolean().meta({ description: "true to mark it, false to unmark it." }),
  }),
  output: z.object({ routine: routineId, favourite: z.boolean() }),
  async handler(ctx, input) {
    const { id } = await findVisibleRoutine(ctx, input.routine);
    if (input.favourite) {
      await ctx.db
        .insert(routineFavourite)
        .values({
          id: ctx.ids.next(),
          userId: ctx.userId,
          routineId: id,
          createdAt: ctx.clock.now(),
        })
        .onConflictDoNothing({ target: [routineFavourite.userId, routineFavourite.routineId] });
    } else {
      await ctx.db
        .delete(routineFavourite)
        .where(and(eq(routineFavourite.userId, ctx.userId), eq(routineFavourite.routineId, id)));
    }
    return { routine: id, favourite: input.favourite };
  },
});
