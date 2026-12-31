import { Laterality } from "../vocabulary/exercise-terms.ts";
import {
  type AdoptedMeaning,
  mapExercises,
  type RoutineStep,
  routineSteps,
  type SentRoutineStep,
} from "./routine-document.ts";

const NO_MEANING: AdoptedMeaning = {
  performanceFields: [],
  laterality: Laterality.Bilateral,
  loadBasis: null,
  distanceScale: null,
};

/**
 * `sent` as it is stored: each exercise step with the meaning it adopts, by `meaningOf` its step
 * id and exercise, in place of what the save says of it. A step `meaningOf` has none for records
 * nothing.
 */
export function withMeanings(
  sent: readonly SentRoutineStep[],
  meaningOf: (step: { id: string; exerciseId: string }) => AdoptedMeaning | undefined,
): RoutineStep[] {
  const adopt = <
    Step extends {
      id: string;
      exerciseId: string;
      exerciseVersion?: number | undefined;
      copiedFrom?: string | undefined;
    },
  >({
    exerciseVersion: _adopted,
    copiedFrom: _source,
    ...step
  }: Step) => ({ ...step, meaning: meaningOf(step) ?? NO_MEANING });
  return routineSteps.parse(
    mapExercises<SentRoutineStep, "exerciseVersion" | "copiedFrom", { meaning: AdoptedMeaning }>(
      sent,
      adopt,
    ),
  );
}
