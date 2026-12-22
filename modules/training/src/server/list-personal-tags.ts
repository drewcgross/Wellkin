import { LOCALE } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { MAX_PERSONAL_TAGS, personalTagOutput } from "./personal-tag-store.ts";
import { exercise, exercisePersonalTag, personalTag } from "./schema.ts";

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

export const listPersonalTags = defineCapability({
  id: "modules.training.listPersonalTags",
  kind: "query",
  description: `List the user's personal tags by name, each with the ids of the exercises it is on, in the order it was put on them. A tag on no exercise is listed too, to put on again. A tag stays on an exercise through its retirement, so retired exercises may be among them (getExercise marks them retired); the library never lists retired exercises. Only the user's own tags, never another user's. Unpaged: a user has at most ${MAX_PERSONAL_TAGS} tags.`,
  input: z.strictObject({}),
  output: z.object({
    tags: z.array(
      personalTagOutput.extend({
        exercises: z.array(z.uuid()).meta({ description: "The exercises it is on." }),
      }),
    ),
  }),
  async handler(ctx) {
    const rows = await ctx.db
      .select({
        id: personalTag.id,
        name: personalTag.name,
        version: personalTag.version,
        exercise: exercise.id,
      })
      .from(personalTag)
      .leftJoin(exercisePersonalTag, eq(exercisePersonalTag.personalTagId, personalTag.id))
      .leftJoin(
        exercise,
        and(eq(exercise.id, exercisePersonalTag.exerciseId), isNull(exercise.deletedAt)),
      )
      .where(eq(personalTag.ownerId, ctx.userId))
      .orderBy(asc(exercisePersonalTag.createdAt), asc(exercisePersonalTag.id));
    const tags = new Map<
      string,
      { id: string; name: string; version: number; exercises: string[] }
    >();
    for (const row of rows) {
      const tag = tags.get(row.id) ?? {
        id: row.id,
        name: row.name,
        version: row.version,
        exercises: [],
      };
      if (row.exercise !== null) tag.exercises.push(row.exercise);
      tags.set(row.id, tag);
    }
    return { tags: [...tags.values()].toSorted((a, b) => collator.compare(a.name, b.name)) };
  },
});
