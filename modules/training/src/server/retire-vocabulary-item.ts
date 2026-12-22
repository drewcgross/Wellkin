import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import {
  changeItem,
  expectedItemVersion,
  findItem,
  itemIdField,
  itemOf,
  vocabularyField,
  vocabularyItemAdminOutput,
} from "./vocabulary-items.ts";

const input = z.strictObject({
  vocabulary: vocabularyField,
  id: itemIdField,
  expectedVersion: expectedItemVersion,
});

export const retireVocabularyItem = defineCapability({
  id: "modules.training.retireVocabularyItem",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Retire an activity category, piece of equipment or exercise family: it stays on every exercise that names it, marked retired, but is no longer offered for new choices. Never deletes it; restoreVocabularyItem undoes it. Bumps its version; an item already retired is returned unchanged. Fails with not_found if the vocabulary has no such item, and with conflict if expectedVersion is not its current version. Administrators only.",
  input,
  output: vocabularyItemAdminOutput,
  async handler(ctx, { vocabulary, id, expectedVersion }) {
    const current = await findItem(ctx, vocabulary, id);
    if (current.retiredAt !== null && current.version === expectedVersion) return itemOf(current);
    return changeItem(ctx, vocabulary, { id, expectedVersion }, { retiredAt: ctx.clock.now() });
  },
});

export const restoreVocabularyItem = defineCapability({
  id: "modules.training.restoreVocabularyItem",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Restore a retired activity category, piece of equipment or exercise family, so it is offered for new choices again. Bumps its version; an item not retired is returned unchanged. Fails with not_found if the vocabulary has no such item, and with conflict if expectedVersion is not its current version. Administrators only.",
  input,
  output: vocabularyItemAdminOutput,
  async handler(ctx, { vocabulary, id, expectedVersion }) {
    const current = await findItem(ctx, vocabulary, id);
    if (current.retiredAt === null && current.version === expectedVersion) return itemOf(current);
    return changeItem(ctx, vocabulary, { id, expectedVersion }, { retiredAt: null });
  },
});
