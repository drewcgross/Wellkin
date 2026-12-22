import type { BaselineExercise } from "./baseline.ts";

/** The baseline's balance exercises. */
export const BALANCE: readonly BaselineExercise[] = [
  {
    key: "single-leg-stand",
    name: "Single-leg stand",
    alternateNames: [],
    description: "A balance on one foot on the floor, held as still as you can.",
    instructions: [
      "Stand tall within reach of something steady to hold if you need it.",
      "Lift one foot off the floor and balance on the other.",
      "Hold, then change legs.",
    ],
    activity: "balance",
    family: "single-leg-balances",
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "none",
    },
    performanceFields: ["hold"],
    laterality: "unilateral",
    loadBasis: "total",
    distanceScale: null,
  },
  {
    key: "balance-pad-single-leg-stand",
    name: "Balance pad single-leg stand",
    alternateNames: [],
    description:
      "A balance on one foot on a soft balance pad, which moves under you more than the floor does.",
    instructions: [
      "Set the pad beside a wall or chair back and step onto it with one foot.",
      "Raise the other foot and settle your balance.",
      "Hold, then step off and repeat on the other leg.",
    ],
    activity: "balance",
    family: "single-leg-balances",
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "needs",
      needs: [["balance-pad"]],
    },
    performanceFields: ["hold"],
    laterality: "unilateral",
    loadBasis: "total",
    distanceScale: null,
  },
];
