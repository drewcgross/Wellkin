// How a link, from the editor or the routine's page, names one of the editor's fields. A control
// carries the name as its `name`; what has no control yet is named by its step.

/** The routine's name. */
export const ROUTINE_NAME = "name";
/** The button that adds an exercise. */
export const ADD_EXERCISE = "add-exercise";

/** What replaces a step's exercise. */
export const exerciseField = (stepId: string): string => `${stepId}.exercise`;
