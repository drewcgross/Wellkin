import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { routineOutput } from "./routine-output.ts";
import { describeRoutine, findVisibleRoutine } from "./routine-reads.ts";

export const getRoutine = defineCapability({
  id: "modules.training.getRoutine",
  kind: "query",
  description:
    "Get one routine by id: a Wellkin routine or one of the user's own, one retired (marked by retiredAt) or not ready to use included. Returns its name, origin, level, description, note, steps in order with their sets, series, targets, recovery and notes, and each exercise the steps name as it is now. Targets are in canonical units, in the meaning each step adopted; a target or time not stated is absent, never zero. Fails with not_found if there is no such routine or it is another user's.",
  input: z.strictObject({ id: z.uuid().meta({ description: "The routine's id." }) }),
  output: routineOutput,
  handler: async (ctx, { id }) => describeRoutine(ctx, await findVisibleRoutine(ctx, id)),
});
