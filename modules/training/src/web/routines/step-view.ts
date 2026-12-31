import { PaceBasis, type UnitSystem } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import type { Routine, RoutineExercise } from "./routines-query.ts";
import type { TargetContext } from "./target-text.ts";

/** What showing a routine's steps needs beside the steps. */
export interface StepView {
  exerciseOf: (id: string) => RoutineExercise | undefined;
  /** How the targets of an exercise in the routine read. */
  contextOf: (
    step: { exerciseId: string; meaning: AdoptedMeaning },
    inSeries: boolean,
  ) => TargetContext;
  unitSystem: UnitSystem;
}

/** The view of `routine`'s steps in the user's `unitSystem`. */
export function useStepView(routine: Routine, unitSystem: UnitSystem): StepView {
  const text = useText();
  const exerciseOf = (id: string) => routine.exercises.find((exercise) => exercise.id === id);
  return {
    exerciseOf,
    unitSystem,
    contextOf: ({ exerciseId, meaning }, inSeries) => ({
      distanceScale: meaning.distanceScale,
      paceBasis: exerciseOf(exerciseId)?.paceBasis ?? PaceBasis.KilometerOrMile,
      inSeries,
      unitSystem,
      text,
    }),
  };
}
