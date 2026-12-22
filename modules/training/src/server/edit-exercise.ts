import { assertVersion, defineCapability, expectedVersionField } from "@wellkin/core/server";
import { z } from "zod";
import { definitionFields, definitionOf } from "../exercise-definition.ts";
import { exerciseOutput } from "./exercise-output.ts";
import { describeExercise } from "./exercise-reads.ts";
import { assertDefinition, findOwnExercise, replaceDefinition } from "./exercise-writes.ts";

export const editExercise = defineCapability({
  id: "modules.training.editExercise",
  kind: "command",
  description:
    "Replace the definition of one of the user's private exercises, retired or not: every field is sent as it should be, and one left out takes its default, as in createExercise. A retired activity category, family, equipment item, muscle group or performance field the exercise already names may stay; it can't be added anew. System exercises can't be edited here. Fails with conflict if expectedVersion is not the exercise's current version, with not_found if the user has no such private exercise, and with rule_violation as createExercise does.",
  input: z.strictObject({
    id: z.uuid().meta({ description: "The private exercise's id." }),
    ...definitionFields,
    expectedVersion: expectedVersionField("exercise"),
  }),
  output: exerciseOutput,
  async handler(ctx, { id, expectedVersion, ...sent }) {
    const stored = await findOwnExercise(ctx, id);
    assertVersion("exercise", stored, expectedVersion);
    const definition = definitionOf(sent);
    await assertDefinition(ctx, definition, stored);
    return describeExercise(ctx, await replaceDefinition(ctx, stored, definition));
  },
});
