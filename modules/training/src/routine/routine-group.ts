import { type BodyRegion, muscleGroupOf } from "../vocabulary/muscle-groups.ts";
import { ActivityKind } from "./activity-kind.ts";
import type { RoutineStep } from "./routine-document.ts";
import { isMobilityOnly, type MusclesOfExercise, workingSets } from "./routine-muscles.ts";

// The headings the routine catalogue lists routines under, worked out from their exercises (#296).

/** A catalogue heading. The order here is the order they are listed in. */
export const RoutineGroup = {
  FullBody: "full_body",
  UpperBody: "upper_body",
  LowerBody: "lower_body",
  CoreAndHips: "core_and_hips",
  Cardio: "cardio",
  Mobility: "mobility",
  Mixed: "mixed",
  NotReady: "not_ready",
} as const;
export type RoutineGroup = (typeof RoutineGroup)[keyof typeof RoutineGroup];

/**
 * The heading for a routine that is ready, or not (`ready`): the first rule that applies. An
 * exercise that states no activity category decides nothing on its own; when none does, the
 * muscles decide, by each region's share of the working sets whose primary muscles are known. A
 * set counts towards every region it works.
 */
export function groupOf(
  routine: { steps: readonly RoutineStep[]; ready: boolean },
  exerciseOf: (id: string) => MusclesOfExercise | undefined,
): RoutineGroup {
  if (!routine.ready) return RoutineGroup.NotReady;
  const used = workingSets(routine.steps, exerciseOf).map(({ exerciseId, sets }) => ({
    sets,
    exercise: exerciseOf(exerciseId),
  }));
  const kinds = new Set(used.flatMap(({ exercise }) => exercise?.activityKind ?? []));
  if (kinds.size > 0 && !kinds.has(ActivityKind.Strength)) {
    return isMobilityOnly(kinds) ? RoutineGroup.Mobility : RoutineGroup.Cardio;
  }
  if (kinds.size > 1) return RoutineGroup.Mixed;

  const count = { upper: 0, core: 0, lower: 0 };
  let total = 0;
  for (const { sets, exercise } of used) {
    const regions = new Set(
      exercise?.muscleGroups.primary.flatMap((id) => muscleGroupOf(id)?.region ?? []),
    );
    if (regions.size > 0) total += sets;
    for (const region of regions) count[region] += sets;
  }
  const mostly = (region: BodyRegion) => count[region] * 3 >= total * 2;
  if (total === 0 || (mostly("upper") && mostly("lower"))) return RoutineGroup.FullBody;
  if (mostly("upper")) return RoutineGroup.UpperBody;
  if (mostly("lower")) return RoutineGroup.LowerBody;
  return mostly("core") || count.upper === 0 ? RoutineGroup.CoreAndHips : RoutineGroup.FullBody;
}
