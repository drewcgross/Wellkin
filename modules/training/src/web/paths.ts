/** Training's root, where the rail's Training entry leads. */
export const TRAINING_PATH = "/training";
/** The exercise library. */
export const EXERCISES_PATH = `${TRAINING_PATH}/exercises`;
/** An exercise in the library. */
export const exercisePath = (id: string) => `${EXERCISES_PATH}/${id}`;
/** A new private exercise. Ranks above `exercisePath(":exercise?")`, so no exercise is `new`. */
export const NEW_EXERCISE_PATH = `${EXERCISES_PATH}/new`;
/** Editing one of the user's own exercises. */
export const editExercisePath = (id: string) => `${exercisePath(id)}/edit`;
/** The routines. */
export const ROUTINES_PATH = `${TRAINING_PATH}/routines`;
/** A routine on its own page. */
export const routinePath = (id: string) => `${ROUTINES_PATH}/${id}`;
/** A new routine. Ranks above `routinePath(":routine?")`, so no routine is `new`. */
export const NEW_ROUTINE_PATH = `${ROUTINES_PATH}/new`;
/** Editing one of the user's own routines. */
export const editRoutinePath = (id: string) => `${routinePath(id)}/edit`;
/** The user's available equipment. */
export const EQUIPMENT_PATH = `${TRAINING_PATH}/equipment`;
