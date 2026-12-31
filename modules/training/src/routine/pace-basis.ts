import { PaceBasis } from "@wellkin/core";

const SWIMMING_FAMILY = "swimming";
const ROWING_MACHINE = "rowing-machine";

/**
 * The distance an exercise's pace is shown per (R-4), from what the baseline catalogue says it is:
 * per 100 m or yd in the swimming family, per 500 m on a rowing machine, else per km or mile. Keys
 * are catalogue keys, which renaming an item never changes; an exercise that uses neither item
 * reads per km or mile.
 */
export function paceBasisOf(exercise: {
  familyKey: string | null;
  equipmentKeys: readonly (string | null)[];
}): PaceBasis {
  if (exercise.familyKey === SWIMMING_FAMILY) return PaceBasis.HundredMetersOrYards;
  if (exercise.equipmentKeys.includes(ROWING_MACHINE)) return PaceBasis.FiveHundredMeters;
  return PaceBasis.KilometerOrMile;
}
