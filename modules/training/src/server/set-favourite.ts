import { defineCapability } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { findVisibleExercise } from "./exercise-reads.ts";
import { favourite } from "./schema.ts";

const exerciseId = z.uuid().meta({ description: "The exercise's id." });

export const setFavourite = defineCapability({
  id: "modules.training.setFavourite",
  kind: "command",
  description:
    "Mark or unmark an exercise as one of the user's favourites: a system exercise or one of their own, retired ones included. Favourites are private to the user. Marking one already marked, or unmarking one that isn't, changes nothing. The last choice made wins: there is no expectedVersion. Returns whether it is now a favourite. Fails with not_found if there is no such exercise or it is another user's.",
  input: z.strictObject({
    exercise: exerciseId,
    favourite: z.boolean().meta({ description: "true to mark it, false to unmark it." }),
  }),
  output: z.object({ exercise: exerciseId, favourite: z.boolean() }),
  async handler(ctx, input) {
    const { id } = await findVisibleExercise(ctx, input.exercise);
    if (input.favourite) {
      await ctx.db
        .insert(favourite)
        .values({
          id: ctx.ids.next(),
          userId: ctx.userId,
          exerciseId: id,
          createdAt: ctx.clock.now(),
        })
        .onConflictDoNothing({ target: [favourite.userId, favourite.exerciseId] });
    } else {
      await ctx.db
        .delete(favourite)
        .where(and(eq(favourite.userId, ctx.userId), eq(favourite.exerciseId, id)));
    }
    return { exercise: id, favourite: input.favourite };
  },
});
