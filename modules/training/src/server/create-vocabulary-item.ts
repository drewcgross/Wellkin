import { CapabilityError, ErrorCode } from "@wellkin/core";
import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { z } from "zod";
import { NAME_TAKEN } from "../vocabulary/administered-vocabularies.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import {
  assertNameFree,
  findItem,
  insertItem,
  itemNameField,
  itemOf,
  storedItem,
  vocabularyField,
  vocabularyItemAdminOutput,
} from "./vocabulary-items.ts";

export const createVocabularyItem = defineCapability({
  id: "modules.training.createVocabularyItem",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Add an item to one of the vocabularies administrators maintain: an activity category (listed after the others), a piece of equipment or an exercise family. It is offered for new choices at once. Idempotent on its id: a retry with the same name returns the stored item (outcome \`replayed\`), and a different name under the same id fails with conflict. Fails with rule_violation \`${NAME_TAKEN}\` on \`name\` when another item in the vocabulary has the name, ignoring case, retired items included. Administrators only.`,
  input: z.strictObject({
    vocabulary: vocabularyField,
    id: z.uuidv7().meta({ description: "A UUIDv7 the client makes for the new item." }),
    name: itemNameField,
  }),
  output: vocabularyItemAdminOutput,
  async handler(ctx, { vocabulary, id, name }) {
    const existing = await storedItem(ctx, vocabulary, id);
    if (existing) return replayed(existing, name);
    await assertNameFree(ctx, vocabulary, name);
    const inserted = await insertItem(ctx, vocabulary, { id, name });
    if (inserted) return outcome(CreateOutcome.Created, itemOf(inserted));
    // A concurrent call with the same id stored it first.
    return replayed(await findItem(ctx, vocabulary, id), name);
  },
});

/** The answer to a create whose id `stored` already has: a replay if it holds `name`. */
function replayed(stored: { name: string } & Parameters<typeof itemOf>[0], name: string) {
  if (stored.name !== name) {
    throw new CapabilityError(ErrorCode.Conflict, "A different item already has this id");
  }
  return outcome(CreateOutcome.Replayed, itemOf(stored));
}
