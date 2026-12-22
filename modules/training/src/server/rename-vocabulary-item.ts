import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { NAME_TAKEN } from "../vocabulary/administered-vocabularies.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import {
  assertNameFree,
  changeItem,
  expectedItemVersion,
  itemIdField,
  itemNameField,
  vocabularyField,
  vocabularyItemAdminOutput,
} from "./vocabulary-items.ts";

export const renameVocabularyItem = defineCapability({
  id: "modules.training.renameVocabularyItem",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Rename an activity category, piece of equipment or exercise family. Exercises refer to it by id, so the new name shows wherever it is used, on every user's exercises too. Bumps its version. Fails with not_found if the vocabulary has no such item, with conflict if expectedVersion is not its current version, and with rule_violation \`${NAME_TAKEN}\` on \`name\` when another item in the vocabulary has the name, ignoring case, retired items included. Administrators only.`,
  input: z.strictObject({
    vocabulary: vocabularyField,
    id: itemIdField,
    name: itemNameField,
    expectedVersion: expectedItemVersion,
  }),
  output: vocabularyItemAdminOutput,
  async handler(ctx, { vocabulary, id, name, expectedVersion }) {
    await assertNameFree(ctx, vocabulary, name, id);
    return changeItem(ctx, vocabulary, { id, expectedVersion }, { name });
  },
});
