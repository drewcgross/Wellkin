import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { z } from "zod";
import { exerciseOutput } from "./exercise-output.ts";
import { describeExercise, findVisibleExercise } from "./exercise-reads.ts";
import {
  assertRoomForAnother,
  definitionOfRow,
  holds,
  insertExercise,
  storedByEarlierTry,
} from "./exercise-writes.ts";
import { copyReferenceLinks } from "./reference-link-store.ts";
import { copyImages } from "./reference-image-store.ts";

// A copy is a new private exercise that starts with its source's definition, reference links and
// images, and shares nothing with it after: no link back, so later edits on either side never reach the
// other. What belongs to the user rather than the exercise (favourite, personal tags) stays with
// the source, and only the baseline gives a catalogue key.

export const copyExercise = defineCapability({
  id: "modules.training.copyExercise",
  kind: "command",
  description:
    "Make a copy of an exercise the user can read, a system one or their own, retired ones included: a new private exercise of the user's with the source's whole definition (name, alternate names, description, instructions, activity category, family, muscle groups, equipment requirement, performance fields, laterality, load basis, distance scale), retired vocabulary items included, and not retired itself. The source's reference links and images are copied onto it in order, as the copy's own, and stay with the copy whatever later happens to the source's. It doesn't carry the source's favourite or personal tags. The copy and its source are independent: editing either never changes the other. Idempotent on id: a retry with the same id and source returns the stored copy (outcome `replayed`) unless either has changed since, which fails with conflict. Fails with not_found when the source is another user's, deleted or missing, or the id is another user's exercise, and with rule_violation on `id` (`too_many`) when the user already has as many exercises as they may.",
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the copy. Retrying with the same id and source is safe: it copies once.",
    }),
    source: z.uuid().meta({ description: "The exercise to copy, from listExercises." }),
  }),
  output: exerciseOutput,
  async handler(ctx, { id, source: sourceId }) {
    const source = await findVisibleExercise(ctx, sourceId);
    const definition = definitionOfRow(source);
    const existing = await storedByEarlierTry(
      ctx,
      id,
      ctx.userId,
      (row) => row.id !== source.id && holds(row, definition),
    );
    if (existing) return outcome(CreateOutcome.Replayed, await describeExercise(ctx, existing));

    // The source's definition kept every rule when it was stored, and its retired items carry
    // over as they are, so it isn't checked again.
    await assertRoomForAnother(ctx, ctx.userId);
    const inserted = await insertExercise(ctx, id, ctx.userId, definition);
    // What else an exercise holds besides its definition is copied here, from source.id to id, in
    // this same transaction.
    await copyReferenceLinks(ctx, source.id, inserted.id);
    await copyImages(ctx, source.id, inserted.id);
    return outcome(CreateOutcome.Created, await describeExercise(ctx, inserted));
  },
});
