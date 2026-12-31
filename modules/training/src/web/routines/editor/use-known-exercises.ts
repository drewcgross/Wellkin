import { useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import { useState } from "react";
import { ExerciseState } from "../../../routine/exercise-state.ts";
import { type Exercise, exerciseQuery } from "../../exercises-query.ts";
import type { RoutineExercise } from "../routines-query.ts";

/** What the editor shows of an exercise a step was just added for. */
const shownOf = (exercise: Exercise): RoutineExercise => ({
  id: exercise.id,
  state: exercise.retiredAt === null ? ExerciseState.Current : ExerciseState.Retired,
  name: exercise.name,
  activityCategory: exercise.activityCategory,
  activityKind: exercise.activityKind,
  paceBasis: exercise.paceBasis,
  equipmentRequirement: exercise.equipmentRequirement,
  meaning: {
    performanceFields: exercise.performanceFields,
    laterality: exercise.laterality,
    loadBasis: exercise.loadBasis,
    distanceScale: exercise.distanceScale,
  },
  version: exercise.version,
});

/** Whichever of the two is the exercise as it is now: one removed no longer has a version. */
const latest = (read: RoutineExercise, since: RoutineExercise | undefined): RoutineExercise =>
  read.version !== null && (since?.version ?? 0) > read.version ? (since ?? read) : read;

/**
 * The exercises the draft's steps use: those the routine was read with, and those read since. A
 * new or copied step takes its exercise as it is now, so each is read again when it is used.
 */
export function useKnownExercises(read: readonly RoutineExercise[]) {
  const client = useClient();
  const queryClient = useQueryClient();
  const [since, setSince] = useState<ReadonlyMap<string, RoutineExercise>>(new Map());
  const current = async (ids: readonly string[]): Promise<Exercise[]> => {
    const found = await Promise.all(
      ids.map((id) => queryClient.fetchQuery({ ...exerciseQuery(client, id), staleTime: 0 })),
    );
    setSince((was) => new Map([...was, ...found.map((each) => [each.id, shownOf(each)] as const)]));
    return found;
  };
  return {
    exercises: [
      ...read.map((each) => latest(each, since.get(each.id))),
      ...[...since.values()].filter(({ id }) => read.every((e) => e.id !== id)),
    ],
    current,
  };
}

/** Runs `task`, and when it fails says so in a toast that offers it again. */
export async function orRetry(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
    toast.error(errorToastText(code), {
      action: { kind: "retry", run: () => void orRetry(task) },
    });
  }
}
