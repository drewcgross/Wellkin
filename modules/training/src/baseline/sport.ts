import type { BaselineExercise } from "./baseline.ts";

/** The baseline's sport exercises. */
export const SPORT: readonly BaselineExercise[] = [
  {
    key: "tennis",
    name: "Tennis",
    alternateNames: [],
    description:
      "A racket sport in which players hit a felt-covered ball over a net across a court, as singles or doubles.",
    instructions: [],
    activity: "sport",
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
];
