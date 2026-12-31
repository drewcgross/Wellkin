import { muscleGroupOf } from "../vocabulary/muscle-groups.ts";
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

type Region = "upper" | "core" | "lower";

const UPPER = new Set(
  "neck traps shoulders chest biceps triceps forearms upper-back lats".split(" "),
);
const CORE = new Set(["abdominals", "obliques", "lower-back"]);

const regionOf = (id: string): Region =>
  UPPER.has(id) ? "upper" : CORE.has(id) ? "core" : "lower";

/**
 * The heading for a routine that is ready, or not (`ready`): the first rule that applies. An
 * exercise that states no activity category decides nothing on its own; when none does, the
 * muscles decide.
 */
export function groupOf(
  routine: { steps: readonly RoutineStep[]; ready: boolean },
  exerciseOf: (id: string) => MusclesOfExercise | undefined,
): RoutineGroup {
  if (!routine.ready) return RoutineGroup.NotReady;
  const used = workingSets(routine.steps).map(({ exerciseId, sets }) => ({
    sets,
    exercise: exerciseOf(exerciseId),
  }));
  const kinds = new Set(used.flatMap(({ exercise }) => exercise?.activityKind ?? []));
  if (kinds.size > 0 && !kinds.has(ActivityKind.Strength)) {
    return isMobilityOnly(kinds) ? RoutineGroup.Mobility : RoutineGroup.Cardio;
  }
  if (kinds.size > 1) return RoutineGroup.Mixed;

  const count = { upper: 0, core: 0, lower: 0 };
  for (const { sets, exercise } of used) {
    const known = (exercise?.muscleGroups.primary ?? []).filter((id) => muscleGroupOf(id));
    for (const region of new Set(known.map(regionOf))) count[region] += sets;
  }
  const total = count.upper + count.core + count.lower;
  if (total === 0) return RoutineGroup.FullBody;
  const mostly = (region: Region) => count[region] * 3 >= total * 2;
  if (mostly("upper")) return RoutineGroup.UpperBody;
  if (mostly("lower")) return RoutineGroup.LowerBody;
  return mostly("core") || count.upper === 0 ? RoutineGroup.CoreAndHips : RoutineGroup.FullBody;
}
