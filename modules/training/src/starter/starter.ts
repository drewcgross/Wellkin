import type { RoutineLevel } from "../routine/routine-document.ts";
import type { StepInput, stepBuilder } from "../seed/routine-steps.ts";

// The shape of the starter routines and groups: the ones Wellkin ships, imported on every migrate
// as the baseline catalogue is. Each has a key, stable forever: its id comes from it, so one
// already stored is left as it is, however an administrator has changed or retired it.

export interface StarterRoutine {
  key: string;
  name: string;
  level: RoutineLevel | null;
  description: string;
  note: string | null;
  /**
   * Its steps, in order. `exercise` gives the id of the baseline exercise with a catalogue key. A
   * step's id comes from its place, so it is the same in every deployment.
   */
  steps: (
    build: ReturnType<typeof stepBuilder>,
    exercise: (catalogueKey: string) => string,
  ) => StepInput[];
}

export interface StarterGroup {
  key: string;
  name: string;
  level: RoutineLevel | null;
  description: string;
  /** Its routines' keys, in order. */
  routines: readonly string[];
}

export interface Starters {
  routines: readonly StarterRoutine[];
  groups: readonly StarterGroup[];
}
