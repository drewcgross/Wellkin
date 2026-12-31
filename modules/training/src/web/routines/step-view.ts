import { PaceBasis, type UnitSystem } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { ExerciseState } from "../../routine/exercise-state.ts";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import { isMissing } from "../../routine/routine-equipment.ts";
import type { Available } from "../equipment-query.ts";
import { exerciseField } from "./editor/field-anchor.ts";
import type { Routine, RoutineExercise } from "./routines-query.ts";
import type { TargetContext } from "./target-text.ts";

/** What showing a routine's steps needs beside the steps. */
export interface StepView {
  exerciseOf: (id: string) => RoutineExercise | undefined;
  isRemoved: (exerciseId: string) => boolean;
  /** How the targets of an exercise in the routine read. */
  contextOf: (
    step: { exerciseId: string; meaning: AdoptedMeaning },
    inSeries: boolean,
  ) => TargetContext;
  unitSystem: UnitSystem;
  /** The equipment an exercise needs and the user hasn't listed; none until theirs is known. */
  notListedOf: (exerciseId: string) => { alternatives: readonly { name: string }[] }[];
  /** Where its owner replaces a step's exercise; null in a routine that isn't the user's. */
  replacePath: (stepId: string) => string | null;
}

/**
 * The view of `routine`'s steps, which use `exercises`, in the user's `unitSystem`, beside the equipment
 * they have. `editPath` is where its owner edits it.
 */
export function useStepView(
  routine: Pick<Routine, "exercises">,
  unitSystem: UnitSystem,
  available: Available | undefined,
  editPath: string | null = null,
): StepView {
  const text = useText();
  const exerciseOf = (id: string) => routine.exercises.find((exercise) => exercise.id === id);
  return {
    exerciseOf,
    isRemoved: (id) => exerciseOf(id)?.state === ExerciseState.Removed,
    unitSystem,
    replacePath: (stepId) => (editPath === null ? null : `${editPath}#${exerciseField(stepId)}`),
    notListedOf: (exerciseId) => {
      const requirement = exerciseOf(exerciseId)?.equipmentRequirement;
      if (available === undefined || requirement?.kind !== "needs") return [];
      return requirement.needs
        .map((alternatives) => ({ alternatives }))
        .filter((need) => isMissing(need, available));
    },
    contextOf: ({ exerciseId, meaning }, inSeries) => ({
      distanceScale: meaning.distanceScale,
      paceBasis: exerciseOf(exerciseId)?.paceBasis ?? PaceBasis.KilometerOrMile,
      inSeries,
      unitSystem,
      text,
    }),
  };
}
