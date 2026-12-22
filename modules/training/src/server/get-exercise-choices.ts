import { LOCALE } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { asc, isNull } from "drizzle-orm";
import { z } from "zod";
import { type VocabularyItem, vocabularyItemOutput } from "./exercise-output.ts";
import { activityCategory, equipment, family } from "./schema.ts";

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });
const byName = (a: VocabularyItem, b: VocabularyItem) => collator.compare(a.name, b.name);
const item = ({ id, name }: { id: string; name: string }): VocabularyItem => ({
  id,
  name,
  retired: false,
});

export const getExerciseChoices = defineCapability({
  id: "modules.training.getExerciseChoices",
  kind: "query",
  description:
    "Get what an exercise can be defined with from Wellkin's administrator-maintained vocabularies: the activity categories, in their own order, and the exercise families and equipment, by name. Retired items are left out: they stay on exercises that name them but are never chosen anew. Muscle groups and performance fields are fixed by Wellkin: see createExercise.",
  input: z.strictObject({}),
  output: z.object({
    activityCategories: z.array(vocabularyItemOutput),
    families: z.array(vocabularyItemOutput),
    equipment: z.array(vocabularyItemOutput),
  }),
  async handler(ctx) {
    // One after another: the reads share the capability's transaction.
    const activities = await ctx.db
      .select()
      .from(activityCategory)
      .where(isNull(activityCategory.retiredAt))
      .orderBy(asc(activityCategory.position));
    const families = await ctx.db.select().from(family).where(isNull(family.retiredAt));
    const equipmentItems = await ctx.db.select().from(equipment).where(isNull(equipment.retiredAt));
    return {
      activityCategories: activities.map(item),
      families: families.map(item).toSorted(byName),
      equipment: equipmentItems.map(item).toSorted(byName),
    };
  },
});
