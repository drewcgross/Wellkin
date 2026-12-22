import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { z } from "zod";
import { definitionFields, definitionOf } from "../exercise-definition.ts";
import { exerciseOutput } from "./exercise-output.ts";
import { describeExercise } from "./exercise-reads.ts";
import {
  assertDefinition,
  assertRoomForAnother,
  holds,
  insertExercise,
  MAX_PRIVATE_EXERCISES,
  storedByEarlierTry,
} from "./exercise-writes.ts";

export const createExercise = defineCapability({
  id: "modules.training.createExercise",
  kind: "command",
  description: `Create a private exercise, seen only by the user: only a name is required, the rest can be added later with editExercise. Its activity category and family come from getExerciseChoices, its equipment from listEquipment; its muscle groups and performance fields are Wellkin's fixed ids. Idempotent on its id: a retry with the same input returns the stored exercise (outcome \`replayed\`); different input under the same id fails with conflict, and an id another user's exercise has fails with not_found. Fails with rule_violation on \`name\` (\`required\`), on \`activityCategoryId\`, \`familyId\`, \`muscleGroups\`, \`performanceFields\` or \`equipmentRequirement\` (\`unknown\`, or \`retired\`: a retired item is never chosen anew), on \`muscleGroups\` (\`both\`: primary and secondary), \`equipmentRequirement\` (\`repeated\`: an item in two needs), \`loadBasis\` (\`without_load\`), \`distanceScale\` (\`without_distance\`), and on \`id\` (\`too_many\`) when the user already has ${MAX_PRIVATE_EXERCISES} exercises.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new exercise. Retrying with the same id and input is safe: it creates the exercise once.",
    }),
    ...definitionFields,
  }),
  output: exerciseOutput,
  async handler(ctx, { id, ...sent }) {
    const definition = definitionOf(sent);
    const existing = await storedByEarlierTry(ctx, id, ctx.userId, (row) => holds(row, definition));
    if (existing) return outcome(CreateOutcome.Replayed, await describeExercise(ctx, existing));

    await assertDefinition(ctx, definition, null);
    await assertRoomForAnother(ctx, ctx.userId);
    const inserted = await insertExercise(ctx, id, ctx.userId, definition);
    return outcome(CreateOutcome.Created, await describeExercise(ctx, inserted));
  },
});
