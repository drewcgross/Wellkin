/** Whether an exercise a routine uses is still offered, retired, or removed outside the app. */
export const ExerciseState = {
  Current: "current",
  Retired: "retired",
  Removed: "removed",
} as const;
export type ExerciseState = (typeof ExerciseState)[keyof typeof ExerciseState];
