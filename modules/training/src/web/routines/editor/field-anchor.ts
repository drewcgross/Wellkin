import type { ToFinish } from "../../../routine/routine-readiness.ts";

// How a link, from the editor or the routine's page, names one of the editor's fields. A control
// carries the name as its `name`; what has no control yet is named by its step.

/** The routine's name. */
export const ROUTINE_NAME = "name";
/** The button that adds an exercise. */
export const ADD_EXERCISE = "add-exercise";

/** The field that finishes `item`. */
export const anchorOf = (item: ToFinish): string =>
  item.kind === "name"
    ? ROUTINE_NAME
    : item.kind === "exercise"
      ? ADD_EXERCISE
      : `${item.stepId}.${PART[item.kind]}`;

/** What finishes a step, by what is missing. */
const PART = {
  emptySeries: "steps",
  emptyInstruction: "text",
  removedExercise: "exercise",
} as const;

/** What replaces a step's exercise. */
export const exerciseField = (stepId: string): string => `${stepId}.${PART.removedExercise}`;
