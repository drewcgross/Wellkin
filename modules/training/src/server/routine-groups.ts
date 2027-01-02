import { defineCapability } from "@wellkin/core/server";
import { and, isNull } from "drizzle-orm";
import { z } from "zod";
import { byName } from "../by-name.ts";
import { MAX_ROUTINE_GROUPS } from "../routine/group-input.ts";
import { FEWEST_SEEN } from "../routine/group-visibility.ts";
import { RoutineLevel } from "../routine/routine-document.ts";
import { seenIn, withRoutines } from "./group-reads.ts";
import { routineSummaryOutput } from "./routine-output.ts";
import { routineGroup } from "./schema.ts";

// How users read Wellkin's groups of routines. Only administrators change them.

export const routineGroupOutput = z.object({
  id: z.uuid(),
  name: z.string(),
  level: z.enum(RoutineLevel).nullable().meta({
    description:
      "The experience level its author chose, not its routines'; null when not specified.",
  }),
  description: z.string().nullable(),
  routines: z.array(routineSummaryOutput).meta({
    description: "Its routines in its order, two or more, as listRoutines lists them.",
  }),
});

export const listRoutineGroups = defineCapability({
  id: "modules.training.listRoutineGroups",
  kind: "query",
  description: `List Wellkin's groups of routines, by name: routines planned to be used together, each group in its own order, which is not a schedule. A group is listed while it isn't retired and has at least ${FEWEST_SEEN} routines that aren't retired, all of them ready to use; a retired routine is left out of its groups until it is restored. A routine can be in several groups. Users can't make or change a group, and their copies of a routine are in none. Unpaged: there are at most ${MAX_ROUTINE_GROUPS}.`,
  input: z.strictObject({}),
  output: z.object({ items: z.array(routineGroupOutput) }),
  async handler(ctx) {
    const groups = await ctx.db
      .select()
      .from(routineGroup)
      .where(and(isNull(routineGroup.ownerId), isNull(routineGroup.retiredAt)));
    return {
      items: (await withRoutines(ctx, groups))
        .flatMap((group) => {
          const { id, name, level, description } = group.row;
          const routines = seenIn(group);
          return routines ? [{ id, name, level, description, routines }] : [];
        })
        .toSorted(byName),
    };
  },
});
