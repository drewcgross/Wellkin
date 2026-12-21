import { LOCALE } from "@wellkin/core";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import type { TrainingText } from "./training-text.ts";

/** What `variationMuscles` reads of an exercise. */
export interface WorksMuscles {
  muscleGroups: { primary: readonly string[]; secondary: readonly string[] };
}

const and = new Intl.ListFormat(LOCALE, { type: "conjunction" });

/**
 * What a variation's row says about its muscles beside the open exercise's: its primary groups
 * when they differ, nothing when they are the same, and that they are not specified when either
 * exercise names no primary group. Saying nothing then would read as working the same muscles.
 */
export function variationMuscles(open: WorksMuscles, variation: WorksMuscles): TrainingText | null {
  const opens = new Set(open.muscleGroups.primary);
  const varies = new Set(variation.muscleGroups.primary);
  if (opens.size === 0 || varies.size === 0) {
    return { key: "modules.training.variations.musclesUnspecified" };
  }
  if (opens.size === varies.size && [...varies].every((id) => opens.has(id))) return null;
  const names = MUSCLE_GROUPS.filter(({ id }) => varies.has(id)).map(({ name }) =>
    name.toLocaleLowerCase(LOCALE),
  );
  return { key: "modules.training.variations.mainly", values: { muscles: and.format(names) } };
}
