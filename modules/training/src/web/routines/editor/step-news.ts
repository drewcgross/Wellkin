import { meaningChanges } from "../../../routine/changed-meaning.ts";
import { ExerciseState } from "../../../routine/exercise-state.ts";
import type { TrainingText } from "../../training-text.ts";
import type { StepView } from "../step-view.ts";
import type { DraftExercise } from "./draft-steps.ts";

const GONE = {
  [ExerciseState.Retired]: { key: "modules.training.routines.libraryChange.retired" },
  [ExerciseState.Removed]: { key: "modules.training.routines.libraryChange.removed" },
} as const satisfies Partial<Record<ExerciseState, TrainingText>>;

/** What became of `step`'s exercise in the library since the step was written. */
export function newsOf(view: StepView, step: DraftExercise) {
  const exercise = view.exerciseOf(step.exerciseId);
  const { id, state, meaning, version } = exercise ?? { state: ExerciseState.Current };
  const now = id && meaning && version ? { id, version, ...meaning } : null;
  return {
    gone: state === ExerciseState.Current ? null : GONE[state],
    now,
    changes: now && meaningChanges(step.meaning, now),
  };
}

/** Whether anything did, so there is a notice to make room for. */
export const hasNotices = (view: StepView, step: DraftExercise): boolean => {
  const { gone, changes } = newsOf(view, step);
  return gone !== null || changes !== null;
};
