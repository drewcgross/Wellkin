import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import { ActivityKind } from "./activity-kind.ts";
import { type RoutineStep, SetKind, StepKind } from "./routine-document.ts";

// The muscles a routine works, worked out from its exercises (R-7). Counts say what the routine
// contains; they never judge or recommend.

/** What an exercise says that decides its routine's muscles. */
export interface MusclesOfExercise {
  /** Null when it states no activity category, or was removed. */
  activityKind: ActivityKind | null;
  /** Muscle group ids. Both empty: it doesn't say. */
  muscleGroups: { primary: readonly string[]; secondary: readonly string[] };
}

export interface RoutineMuscles {
  /** Whether it holds mobility exercises only, which stretch their muscles. */
  stretches: boolean;
  /** Muscle groups primary for any exercise, with their working sets: most first, then head to foot. */
  primary: { id: string; sets: number }[];
  /**
   * The working sets by the primary muscles they work together, in the order first used, so the
   * sets that work any of several muscles can be counted once each.
   */
  primarySets: { ids: string[]; sets: number }[];
  /** Muscle groups secondary for some exercise and primary for none, head to foot. */
  secondary: string[];
  /** Each exercise that doesn't say which muscles it works, once, in the order first used. */
  unspecified: string[];
  /**
   * Each exercise it has no working sets of, once, in the order first used: only warm-up sets,
   * cardio done in one go, or any in a routine that only stretches, as a stretch isn't a set worked.
   */
  uncounted: string[];
}

/**
 * Each use of an exercise with its working sets: a series counts one a round, warm-ups none.
 * Cardio done in one go, as an easy run is, has none either, though it is stored as one set.
 */
export const workingSets = (
  steps: readonly RoutineStep[],
  exerciseOf: (id: string) => MusclesOfExercise | undefined,
): { exerciseId: string; sets: number }[] =>
  steps.flatMap((step) => {
    if (step.kind === StepKind.Exercise) {
      const sets = step.sets.filter(({ kind }) => kind === SetKind.Working).length;
      const isContinuous =
        sets === 1 && exerciseOf(step.exerciseId)?.activityKind === ActivityKind.Cardio;
      return [{ exerciseId: step.exerciseId, sets: isContinuous ? 0 : sets }];
    }
    return step.kind === StepKind.Series
      ? step.steps.flatMap((member) =>
          member.kind === StepKind.Exercise
            ? [{ exerciseId: member.exerciseId, sets: step.rounds }]
            : [],
        )
      : [];
  });

/** Whether `kinds`, those the exercises state, are mobility and nothing else. */
export const isMobilityOnly = (kinds: ReadonlySet<ActivityKind>) =>
  kinds.size === 1 && kinds.has(ActivityKind.Mobility);

/** The muscles `steps` work; an exercise `exerciseOf` doesn't know is unspecified. */
export function musclesOf(
  steps: readonly RoutineStep[],
  exerciseOf: (id: string) => MusclesOfExercise | undefined,
): RoutineMuscles {
  const kinds = new Set<ActivityKind>();
  const sets = new Map<string, number>();
  const together = new Map<string, { ids: string[]; sets: number }>();
  const secondary = new Set<string>();
  const unspecified = new Set<string>();
  const uses = workingSets(steps, exerciseOf);
  for (const use of uses) {
    const exercise = exerciseOf(use.exerciseId);
    if (exercise?.activityKind) kinds.add(exercise.activityKind);
    const groups = exercise?.muscleGroups ?? { primary: [], secondary: [] };
    if (groups.primary.length + groups.secondary.length === 0) unspecified.add(use.exerciseId);
    for (const id of groups.primary) sets.set(id, (sets.get(id) ?? 0) + use.sets);
    if (groups.primary.length > 0 && use.sets > 0) {
      const ids = groups.primary.toSorted();
      const key = ids.join(" ");
      together.set(key, { ids, sets: (together.get(key)?.sets ?? 0) + use.sets });
    }
    for (const id of groups.secondary) secondary.add(id);
  }
  const stretches = isMobilityOnly(kinds);
  const worked = new Set(uses.flatMap((use) => (use.sets > 0 ? use.exerciseId : [])));
  return {
    stretches,
    primary: MUSCLE_GROUPS.flatMap(({ id }) => {
      const count = sets.get(id);
      return count === undefined ? [] : [{ id, sets: count }];
    }).toSorted((a, b) => b.sets - a.sets),
    primarySets: [...together.values()],
    secondary: MUSCLE_GROUPS.flatMap(({ id }) => (secondary.has(id) && !sets.has(id) ? id : [])),
    unspecified: [...unspecified],
    uncounted: [...new Set(uses.map(({ exerciseId }) => exerciseId))].filter(
      (id) => stretches || !worked.has(id),
    ),
  };
}
