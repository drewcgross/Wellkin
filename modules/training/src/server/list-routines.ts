import { defineCapability } from "@wellkin/core/server";
import { isNull } from "drizzle-orm";
import { z } from "zod";
import { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import { routineSummaryOutput } from "./routine-output.ts";
import { summariesOf, visibleRoutines } from "./routine-reads.ts";
import { MAX_PRIVATE_ROUTINES, MAX_SYSTEM_ROUTINES } from "./routine-writes.ts";
import { routine } from "./schema.ts";

export const listRoutines = defineCapability({
  id: "modules.training.listRoutines",
  kind: "query",
  description: `List the routines the user can use: Wellkin's that are ready to use, and all the user's own, never retired ones. Ordered by catalogue heading (full body, upper body, lower body, core and hips, cardio, mobility, mixed activities, then the user's own that aren't ready), then by name. Unpaged: there are at most ${MAX_SYSTEM_ROUTINES} Wellkin routines and ${MAX_PRIVATE_ROUTINES} of the user's own. Listing a routine never means it is recommended or suitable.`,
  input: z.strictObject({}),
  output: z.object({ items: z.array(routineSummaryOutput) }),
  async handler(ctx) {
    const rows = await visibleRoutines(ctx, isNull(routine.retiredAt));
    const items = await summariesOf(ctx, rows);
    return {
      items: items.filter(({ origin, ready }) => ready || origin === ExerciseOrigin.Private),
    };
  },
});
