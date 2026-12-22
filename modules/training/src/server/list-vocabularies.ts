import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import { itemsOf, Vocabulary, vocabularyItemAdminOutput } from "./vocabulary-items.ts";

export const listVocabularies = defineCapability({
  id: "modules.training.listVocabularies",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description:
    "List every item of the vocabularies administrators maintain, retired ones included: activity categories in the order the library groups exercises by, equipment and exercise families by name. Each with its id, name, baseline catalogue key (null for one an administrator added), whether it is retired, and its version. Muscle groups and performance fields ship with releases and are not listed here. Administrators only.",
  input: z.strictObject({}),
  output: z.object({
    activityCategories: z.array(vocabularyItemAdminOutput),
    equipment: z.array(vocabularyItemAdminOutput),
    families: z.array(vocabularyItemAdminOutput),
  }),
  async handler(ctx) {
    const [activityCategories, equipment, families] = await Promise.all([
      itemsOf(ctx, Vocabulary.ActivityCategory),
      itemsOf(ctx, Vocabulary.Equipment),
      itemsOf(ctx, Vocabulary.Family),
    ]);
    return { activityCategories, equipment, families };
  },
});
