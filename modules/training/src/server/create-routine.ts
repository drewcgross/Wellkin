import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { z } from "zod";
import { MAX_PRIVATE_ROUTINES } from "../routine/routine-document.ts";
import { holdsRoutine, routineFields } from "../routine/routine-input.ts";
import { routineOutput } from "./routine-output.ts";
import { describeRoutine } from "./routine-reads.ts";
import {
  assertRoomForRoutine,
  insertRoutine,
  routineOfEarlierTry,
  routineToStore,
} from "./routine-writes.ts";

export const createRoutine = defineCapability({
  id: "modules.training.createRoutine",
  kind: "command",
  description: `Create a private routine, seen only by the user: only a name is required, and it is saved whether or not it is ready to use. Its steps are exercises with sets, warm-ups, cooldowns, rests, instructions, and series of exercises, rests and instructions repeated in rounds. Every target is optional; one left out is not zero. Idempotent on its id: a retry with the same input returns the stored routine (outcome \`replayed\`); different input under the same id fails with conflict, and an id another user's routine has fails with not_found. Fails with conflict when an exercise changed since the exerciseVersion sent, and with rule_violation on \`name\` (\`required\`), on \`id\` (\`too_many\`: the user already has ${MAX_PRIVATE_ROUTINES} routines), on \`steps\` (\`too_many\`: too many sets and rounds in all), and on \`<step or set id>.<part>\`: \`exerciseId\` (\`unknown\`, \`retired\`), \`exerciseVersion\` (\`required\`), \`id\` (\`repeated\`), \`rounds\` (\`outside_limits\`, \`not_whole_number\`, \`not_every_round\`), \`time\` and \`recovery\` (\`outside_limits\`, \`not_a_range\`, \`recovery_elsewhere\`, \`after_last_set\`), and \`targets.<field>\` or \`rounds.<index>.<field>\` (\`not_recorded\`, \`outside_limits\`, \`not_whole_number\`, \`not_a_range\`: low must be below high, \`with_failure\`: reps in reserve beside to failure, \`with_distance\`: duration beside distance).`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new routine. Retrying with the same id and input is safe: it creates the routine once.",
    }),
    ...routineFields,
  }),
  output: routineOutput,
  async handler(ctx, { id, ...sent }) {
    const existing = await routineOfEarlierTry(ctx, id, ctx.userId, (row) =>
      holdsRoutine(row, sent),
    );
    if (existing) return outcome(CreateOutcome.Replayed, await describeRoutine(ctx, existing));

    const definition = await routineToStore(ctx, ctx.userId, sent, null);
    await assertRoomForRoutine(ctx, ctx.userId);
    const inserted = await insertRoutine(ctx, id, ctx.userId, definition);
    return outcome(CreateOutcome.Created, await describeRoutine(ctx, inserted));
  },
});
