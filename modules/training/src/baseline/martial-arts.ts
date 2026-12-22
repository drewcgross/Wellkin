import type { BaselineExercise } from "./baseline.ts";

/** The baseline's martial arts exercises. */
export const MARTIAL_ARTS: readonly BaselineExercise[] = [
  {
    key: "boxing",
    name: "Boxing",
    alternateNames: [],
    description:
      "The combat sport of punches thrown with gloved fists, trained through classes, drills and bouts.",
    instructions: [],
    activity: "martial-arts",
    family: null,
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "none",
    },
    performanceFields: ["duration"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: null,
  },
  {
    key: "heavy-bag",
    name: "Heavy bag work",
    alternateNames: [],
    description:
      "Striking practice on a hanging heavy bag, with gloves on, usually in timed rounds.",
    instructions: [],
    activity: "martial-arts",
    family: null,
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "needs",
      needs: [["heavy-bag"], ["boxing-gloves", "mma-gloves"]],
    },
    performanceFields: ["duration"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: null,
  },
];
