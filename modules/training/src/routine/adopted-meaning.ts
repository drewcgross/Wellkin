import { Laterality } from "../vocabulary/exercise-terms.ts";
import {
  type AdoptedMeaning,
  type RoutineStep,
  routineSteps,
  type SentRoutineStep,
  StepKind,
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
    sent.map((step) => {
      if (step.kind === StepKind.Exercise) return adopt(step);
      if (step.kind !== StepKind.Series) return step;
      const steps = step.steps.map((member) =>
        member.kind === StepKind.Exercise ? adopt(member) : member,
      );
      return { ...step, steps };
    }),
  );
}
