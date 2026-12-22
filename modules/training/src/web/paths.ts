/** Training's root, where the rail's Training entry leads. */
export const TRAINING_PATH = "/training";
/** The exercise library. */
export const EXERCISES_PATH = `${TRAINING_PATH}/exercises`;
/** An exercise in the library. */
export const exercisePath = (id: string) => `${EXERCISES_PATH}/${id}`;
/** The user's available equipment. */
export const EQUIPMENT_PATH = `${TRAINING_PATH}/equipment`;
