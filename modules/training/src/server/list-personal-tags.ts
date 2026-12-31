import { LOCALE } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { MAX_PERSONAL_TAGS, personalTagOutput } from "./personal-tag-store.ts";
import {
  exercise,
  exercisePersonalTag,
  personalTag,
  routine,
  routinePersonalTag,
} from "./schema.ts";

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

export const listPersonalTags = defineCapability({
  id: "modules.training.listPersonalTags",
  kind: "query",
  description: `List the user's personal tags by name, each with the ids of the exercises and of the routines it is on, in the order it was put on them. A user has one set of tags, for both. A tag on nothing is listed too, to put on again. A tag stays on an exercise or routine through its retirement, so retired ones may be among them (getExercise and getRoutine mark them retired). Only the user's own tags, never another user's. Unpaged: a user has at most ${MAX_PERSONAL_TAGS} tags.`,
  input: z.strictObject({}),
  output: z.object({
    tags: z.array(
      personalTagOutput.extend({
        exercises: z.array(z.uuid()).meta({ description: "The exercises it is on." }),
        routines: z.array(z.uuid()).meta({ description: "The routines it is on." }),
      }),
    ),
  }),
  async handler(ctx) {
    const own = eq(personalTag.ownerId, ctx.userId);
    // One after another: the reads share the capability's transaction.
    const tags = await ctx.db
      .select({ id: personalTag.id, name: personalTag.name, version: personalTag.version })
      .from(personalTag)
      .where(own);
    const onExercises = await ctx.db
      .select({ tag: personalTag.id, id: exercise.id })
      .from(exercisePersonalTag)
      .innerJoin(personalTag, eq(personalTag.id, exercisePersonalTag.personalTagId))
      .innerJoin(exercise, eq(exercise.id, exercisePersonalTag.exerciseId))
      .where(and(own, isNull(exercise.deletedAt)))
      .orderBy(asc(exercisePersonalTag.createdAt), asc(exercisePersonalTag.id));
    const onRoutines = await ctx.db
      .select({ tag: personalTag.id, id: routine.id })
      .from(routinePersonalTag)
      .innerJoin(personalTag, eq(personalTag.id, routinePersonalTag.personalTagId))
      .innerJoin(routine, eq(routine.id, routinePersonalTag.routineId))
      .where(and(own, isNull(routine.deletedAt)))
      .orderBy(asc(routinePersonalTag.createdAt), asc(routinePersonalTag.id));
    const exercises = Map.groupBy(onExercises, ({ tag }) => tag);
    const routines = Map.groupBy(onRoutines, ({ tag }) => tag);
    return {
      tags: tags
        .map((tag) => ({
          ...tag,
          exercises: (exercises.get(tag.id) ?? []).map(({ id }) => id),
          routines: (routines.get(tag.id) ?? []).map(({ id }) => id),
        }))
        .toSorted((a, b) => collator.compare(a.name, b.name)),
    };
  },
});
