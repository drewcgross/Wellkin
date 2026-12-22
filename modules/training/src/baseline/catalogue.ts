import type { Baseline } from "./baseline.ts";

/**
 * The baseline catalogue Wellkin ships. Every migrate imports what is missing from it. Activity
 * categories are listed in the order the library groups by. Exercises, with the equipment and
 * families they use, are added by the baseline catalogue's batches.
 */
export const BASELINE: Baseline = {
  activityCategories: [
    { key: "strength", name: "Strength" },
    { key: "cardio", name: "Cardio" },
    { key: "mobility", name: "Mobility" },
    { key: "balance", name: "Balance" },
    { key: "sport", name: "Sport" },
    { key: "martial-arts", name: "Martial arts" },
  ],
  families: [],
  equipment: [],
  exercises: [],
};
