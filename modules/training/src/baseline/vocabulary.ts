import type { BaselineItem } from "./baseline.ts";

/** The baseline's exercise families. Each has at least two baseline members. */
export const FAMILIES: readonly BaselineItem[] = [
  {
    key: "squats",
    name: "Squats",
  },
  {
    key: "lunges",
    name: "Lunges",
  },
  {
    key: "push-ups",
    name: "Push-ups",
  },
  {
    key: "pull-ups",
    name: "Pull-ups",
  },
  {
    key: "planks",
    name: "Planks",
  },
  {
    key: "carries",
    name: "Carries",
  },
  {
    key: "curls",
    name: "Curls",
  },
  {
    key: "shoulder-raises",
    name: "Shoulder raises",
  },
  {
    key: "running",
    name: "Running",
  },
  {
    key: "swimming",
    name: "Swimming",
  },
  {
    key: "hamstring-stretches",
    name: "Hamstring stretches",
  },
  {
    key: "single-leg-balances",
    name: "Single-leg balances",
  },
];

/** The baseline's equipment items. */
export const EQUIPMENT: readonly BaselineItem[] = [
  {
    key: "barbell",
    name: "Barbell",
  },
  {
    key: "squat-rack",
    name: "Squat rack",
  },
  {
    key: "adjustable-squat-stand",
    name: "Adjustable squat stand",
  },
  {
    key: "dumbbells",
    name: "Dumbbells",
  },
  {
    key: "kettlebells",
    name: "Kettlebells",
  },
  {
    key: "bench",
    name: "Bench",
  },
  {
    key: "adjustable-bench",
    name: "Adjustable bench",
  },
  {
    key: "elevated-surface",
    name: "Elevated surface",
  },
  {
    key: "pull-up-bar",
    name: "Pull-up bar",
  },
  {
    key: "resistance-band",
    name: "Resistance band",
  },
  {
    key: "treadmill",
    name: "Treadmill",
  },
  {
    key: "pool",
    name: "Pool",
  },
  {
    key: "balance-pad",
    name: "Balance pad",
  },
  {
    key: "heavy-bag",
    name: "Heavy bag",
  },
  {
    key: "boxing-gloves",
    name: "Boxing gloves",
  },
  {
    key: "mma-gloves",
    name: "MMA gloves",
  },
];
