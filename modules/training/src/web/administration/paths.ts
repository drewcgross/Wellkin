import { TRAINING_PATH } from "../paths.ts";

/** The Training catalogue, where administrators maintain Training's system data (ADR 0012). */
export const ADMINISTRATION_PATH = `${TRAINING_PATH}/administration`;
/** System routines, listed or one on its own page; `routines/new` starts one. */
export const ADMINISTRATION_ROUTINES_PATH = `${ADMINISTRATION_PATH}/routines`;
/** Wellkin's groups of routines, listed or one in its editor; `routine-groups/new` starts one. */
export const ADMINISTRATION_ROUTINE_GROUPS_PATH = `${ADMINISTRATION_PATH}/routine-groups`;
export const EQUIPMENT_ADMINISTRATION_PATH = `${ADMINISTRATION_PATH}/equipment`;
export const ACTIVITY_CATEGORIES_ADMINISTRATION_PATH = `${ADMINISTRATION_PATH}/activity-categories`;
export const FAMILIES_ADMINISTRATION_PATH = `${ADMINISTRATION_PATH}/families`;
export const BUILT_IN_ADMINISTRATION_PATH = `${ADMINISTRATION_PATH}/built-in`;
/** System exercises, listed with the chosen one beside them; `exercises/new` adds one. */
export const ADMINISTRATION_EXERCISES_PATH = `${ADMINISTRATION_PATH}/exercises`;
