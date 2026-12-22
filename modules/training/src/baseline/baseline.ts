import type { DistanceScale, Laterality, LoadBasis } from "../vocabulary/exercise-terms.ts";

// The shape of the baseline catalogue: the system data Wellkin ships, imported on every migrate.
// Each item names its catalogue key, stable forever: the import matches on it, and an item whose
// key is already stored is left as it is, however an administrator has changed or retired it.

/** A baseline activity category, family or equipment item. */
export interface BaselineItem {
  key: string;
  name: string;
}

/** A baseline equipment requirement: needs name equipment by catalogue key. */
export type BaselineRequirement =
  | { kind: "none" }
  | { kind: "needs"; needs: readonly (readonly string[])[] };

/** A baseline system exercise. Vocabulary items are named by catalogue key. */
export interface BaselineExercise {
  key: string;
  name: string;
  alternateNames: readonly string[];
  description: string | null;
  /** The steps, in order. */
  instructions: readonly string[];
  /** An activity category's key: every system exercise states one. */
  activity: string;
  family: string | null;
  muscleGroups: { primary: readonly string[]; secondary: readonly string[] };
  /** Every system exercise states its equipment, so it is never unknown. */
  equipment: BaselineRequirement;
  /** Performance field ids. */
  performanceFields: readonly string[];
  laterality: Laterality;
  /** Only with the load field. */
  loadBasis: LoadBasis | null;
  /** Only with the distance field. */
  distanceScale: DistanceScale | null;
}

export interface Baseline {
  /** In the order the library groups exercises by. */
  activityCategories: readonly BaselineItem[];
  families: readonly BaselineItem[];
  equipment: readonly BaselineItem[];
  exercises: readonly BaselineExercise[];
}
