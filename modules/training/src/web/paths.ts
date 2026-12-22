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
/** The user's available equipment. */
export const EQUIPMENT_PATH = `${TRAINING_PATH}/equipment`;
