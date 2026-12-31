import { defineCapability } from "@wellkin/core/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { MAX_PRIVATE_ROUTINES } from "../routine/routine-document.ts";
import { MAX_PRIVATE_EXERCISES, MAX_SYSTEM_EXERCISES } from "./exercise-writes.ts";
import { MAX_SYSTEM_ROUTINES } from "./routine-writes.ts";
import { exercise, favourite, routine, routineFavourite } from "./schema.ts";

export const listFavourites = defineCapability({
  id: "modules.training.listFavourites",
  kind: "query",
  description: `List the ids of the user's favourite exercises and favourite routines, each in the order they were marked. A favourite stays through its exercise's or routine's retirement, so retired ones may be among them (getExercise and getRoutine mark them retired); the library never lists retired exercises, and listRoutines lists a retired routine only while it is a favourite. Only the user's own favourites, never another user's. Unpaged: at most one per exercise and routine the user can see, and there are at most ${MAX_SYSTEM_EXERCISES} system exercises and ${MAX_PRIVATE_EXERCISES} of the user's own, and ${MAX_SYSTEM_ROUTINES} Wellkin routines and ${MAX_PRIVATE_ROUTINES} of the user's own.`,
  input: z.strictObject({}),
  output: z.object({ exercises: z.array(z.uuid()), routines: z.array(z.uuid()) }),
  async handler(ctx) {
    const exercises = await ctx.db
      .select({ id: favourite.exerciseId })
      .from(favourite)
      .innerJoin(exercise, eq(exercise.id, favourite.exerciseId))
      .where(and(eq(favourite.userId, ctx.userId), isNull(exercise.deletedAt)))
      .orderBy(asc(favourite.createdAt), asc(favourite.id));
    const routines = await ctx.db
      .select({ id: routineFavourite.routineId })
      .from(routineFavourite)
      .innerJoin(routine, eq(routine.id, routineFavourite.routineId))
      .where(and(eq(routineFavourite.userId, ctx.userId), isNull(routine.deletedAt)))
      .orderBy(asc(routineFavourite.createdAt), asc(routineFavourite.id));
    return { exercises: exercises.map(({ id }) => id), routines: routines.map(({ id }) => id) };
  },
});
