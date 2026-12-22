import type { BaselineExercise } from "./baseline.ts";

/** The baseline's cardio exercises. */
export const CARDIO: readonly BaselineExercise[] = [
  {
    key: "running",
    name: "Running",
    alternateNames: ["Jogging"],
    description: "A run outside, on roads, trails or a track, at any pace.",
    instructions: [],
    activity: "cardio",
    family: "running",
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "none",
    },
    performanceFields: ["duration", "distance"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: "long",
  },
  {
    key: "treadmill-running",
    name: "Treadmill running",
    alternateNames: [],
    description: "A run on a treadmill, at any speed or incline.",
    instructions: [],
    activity: "cardio",
    family: "running",
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "needs",
      needs: [["treadmill"]],
    },
    performanceFields: ["setting", "duration", "distance"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: "long",
  },
  {
    key: "freestyle-swimming",
    name: "Freestyle swimming",
    alternateNames: ["Front crawl"],
    description:
      "A face-down stroke with alternating overarm pulls and a flutter kick, turning your head to the side to breathe.",
    instructions: [],
    activity: "cardio",
    family: "swimming",
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "needs",
      needs: [["pool"]],
    },
    performanceFields: ["duration", "distance"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: "short",
  },
  {
    key: "breaststroke",
    name: "Breaststroke",
    alternateNames: [],
    description:
      "A face-down stroke with both arms sweeping out and back together and a frog-like kick, lifting your head to breathe on each cycle.",
    instructions: [],
    activity: "cardio",
    family: "swimming",
    muscleGroups: {
      primary: [],
      secondary: [],
    },
    equipment: {
      kind: "needs",
      needs: [["pool"]],
    },
    performanceFields: ["duration", "distance"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: "short",
  },
];
