import type { BaselineExercise } from "./baseline.ts";

/** The baseline's mobility exercises. */
export const MOBILITY: readonly BaselineExercise[] = [
  {
    key: "standing-hamstring-stretch",
    name: "Standing hamstring stretch",
    alternateNames: [],
    description: "A standing forward fold from the hips that stretches the backs of your thighs.",
    instructions: [
      "Stand with your feet hip-width apart and your knees soft.",
      "Hinge forward from your hips and let your hands reach toward your shins or the floor.",
      "Stop where you feel the stretch behind your thighs and hold.",
      "Hinge back up slowly to stand.",
    ],
    activity: "mobility",
    family: "hamstring-stretches",
    muscleGroups: {
      primary: ["hamstrings"],
      secondary: ["lower-back", "calves"],
    },
    equipment: {
      kind: "none",
    },
    performanceFields: ["hold"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: null,
  },
  {
    key: "seated-hamstring-stretch",
    name: "Seated hamstring stretch",
    alternateNames: [],
    description:
      "A stretch for the backs of your thighs, sitting with your legs out straight and reaching toward your feet.",
    instructions: [
      "Sit on the floor with both legs straight in front of you.",
      "Sit up tall, then lean forward from your hips toward your feet.",
      "Hold at the point of a gentle pull in your hamstrings.",
    ],
    activity: "mobility",
    family: "hamstring-stretches",
    muscleGroups: {
      primary: ["hamstrings"],
      secondary: ["lower-back", "calves"],
    },
    equipment: {
      kind: "none",
    },
    performanceFields: ["hold"],
    laterality: "bilateral",
    loadBasis: "total",
    distanceScale: null,
  },
];
