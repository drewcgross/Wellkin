import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { goalOutput } from "./goal.ts";
import { goalWithFacts } from "./goal-facts.ts";
import { findOwnGoal, goalId } from "./goal-store.ts";

export const getGoal = defineCapability({
  id: "modules.goals.getGoal",
  kind: "query",
  description:
    "Get one of the user's goals by id, with its derived progress (the metric's current value and when it was taken, the remaining difference or met with the date first met, whether the deadline has passed) and the version to pass back as `expectedVersion` when changing it. Progress is unavailable while the metric's module is. Fails with not_found if there is no such goal.",
  input: z.strictObject({ id: goalId }),
  output: goalOutput,
  async handler(ctx, { id }) {
    return goalWithFacts(ctx, await findOwnGoal(ctx, id));
  },
});
