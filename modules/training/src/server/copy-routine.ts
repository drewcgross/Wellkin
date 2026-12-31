import { isDeepStrictEqual } from "node:util";
import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { z } from "zod";
import { routineFields } from "../routine/routine-input.ts";
import { ROUTINE_NAME_MAX } from "../routine/routine-document.ts";
import { routineOutput } from "./routine-output.ts";
import { describeRoutine, findVisibleRoutine } from "./routine-reads.ts";
import {
  assertRoomForRoutine,
  definitionOfRoutine,
  insertRoutine,
  MAX_PRIVATE_ROUTINES,
  routineOfEarlierTry,
} from "./routine-writes.ts";

// A copy is a new private routine that starts with its source's definition and shares nothing with
// it after: no link back, so later edits on either side never reach the other. What belongs to the
// user rather than the routine (favourite, personal tags, a place in a group) stays with the source.

export const copyRoutine = defineCapability({
  id: "modules.training.copyRoutine",
  kind: "command",
  description: `Make a copy of a routine the user can read, a Wellkin routine or their own, one retired or not ready to use included: a new private routine of the user's, under the name given or else the source's, with the source's description, level, note and every step (sets, series, targets by round, recovery, notes), and not retired itself. Each step keeps the exercise meaning the source adopted, even when its exercise changed, was retired or was removed since. The exercises themselves aren't copied: both routines use the same ones. The copy isn't a favourite, has no personal tags and is in no group. The copy and its source are independent: editing either never changes the other. Idempotent on id: a retry with the same id, source and name returns the stored copy (outcome \`replayed\`) unless either has changed since, which fails with conflict. Fails with not_found when the source is another user's, deleted or missing, or the id is another user's routine, and with rule_violation on \`id\` (\`too_many\`) when the user already has ${MAX_PRIVATE_ROUTINES} routines.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the copy. Retrying with the same id, source and name is safe: it copies once.",
    }),
    source: z.uuid().meta({ description: "The routine to copy, from listRoutines." }),
    name: routineFields.name.optional().meta({
      description: `The copy's name; the source's when left out. Up to ${ROUTINE_NAME_MAX} characters.`,
    }),
  }),
  output: routineOutput,
  async handler(ctx, { id, source: sourceId, name }) {
    const source = await findVisibleRoutine(ctx, sourceId);
    const definition = { ...definitionOfRoutine(source), name: name ?? source.name };
    const existing = await routineOfEarlierTry(
      ctx,
      id,
      ctx.userId,
      (row) => row.id !== source.id && isDeepStrictEqual(definitionOfRoutine(row), definition),
    );
    if (existing) return outcome(CreateOutcome.Replayed, await describeRoutine(ctx, existing));

    // The source's steps kept every rule when they were stored, and its retired and removed
    // exercises carry over as they are, so they aren't checked again.
    await assertRoomForRoutine(ctx, ctx.userId);
    const inserted = await insertRoutine(ctx, id, ctx.userId, definition);
    return outcome(CreateOutcome.Created, await describeRoutine(ctx, inserted));
  },
});
