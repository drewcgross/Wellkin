import { defineCapability } from "@wellkin/core/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { MAX_PRIVATE_EXERCISES, MAX_SYSTEM_EXERCISES } from "./exercise-writes.ts";
import { exercise, favourite } from "./schema.ts";

export const listFavourites = defineCapability({
  id: "modules.training.listFavourites",
  kind: "query",
  description: `List the ids of the user's favourite exercises, in the order they were marked. A favourite stays through its exercise's retirement, so retired exercises may be among them (getExercise marks them retired); the library never lists retired exercises. Only the user's own favourites, never another user's. Unpaged: at most one per exercise the user can see, and there are at most ${MAX_SYSTEM_EXERCISES} system exercises and ${MAX_PRIVATE_EXERCISES} of the user's own.`,
  input: z.strictObject({}),
  output: z.object({ exercises: z.array(z.uuid()) }),
  async handler(ctx) {
    const rows = await ctx.db
      .select({ id: favourite.exerciseId })
      .from(favourite)
      .innerJoin(exercise, eq(exercise.id, favourite.exerciseId))
      .where(and(eq(favourite.userId, ctx.userId), isNull(exercise.deletedAt)))
      .orderBy(asc(favourite.createdAt), asc(favourite.id));
    return { exercises: rows.map((row) => row.id) };
  },
});
