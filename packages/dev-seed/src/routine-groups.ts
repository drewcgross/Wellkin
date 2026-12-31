import { minutes, reps, seconds, type stepBuilder } from "@wellkin/training/seed";
import type { SeedRoutine, SeedRoutineGroup } from "@wellkin/training/seed/server";
import { exercise, routine, routineSeedId } from "./routines.ts";

// Wellkin's groups of routines the seed adds, and the routines in them.

type Build = ReturnType<typeof stepBuilder>;

/** A warm-up, then three sets of each exercise by its catalogue key, for `repetitions` each. */
const threeSetsEach =
  (keys: readonly string[], repetitions: [least: number, most: number]) => (build: Build) => [
    build.warmUp(minutes(5)),
    ...keys.map((key) =>
      build.exercise(
        exercise(key),
        3,
        { repetitions: reps(...repetitions) },
        { recovery: seconds(90) },
      ),
    ),
    build.cooldown(minutes(5)),
  ];

const wellkin = (
  key: string,
  details: Parameters<typeof routine>[2],
  exercises: readonly string[],
  repetitions: [least: number, most: number],
) => routine(key, null, details, threeSetsEach(exercises, repetitions));

const fullBody = (day: string, description: string, exercises: readonly string[]) =>
  wellkin(
    `full-body-${day}`,
    { name: `Full body ${day}`, level: "beginner", description },
    exercises,
    [8, 12],
  );

const FULL_BODY = [
  fullBody("one", "Squat, press and row.", [
    "goblet-squat",
    "dumbbell-bench-press",
    "single-arm-dumbbell-row",
    "standing-calf-raise",
    "crunch",
  ]),
  fullBody("two", "Hinge, overhead press and pull.", [
    "dumbbell-romanian-deadlift",
    "dumbbell-shoulder-press",
    "lat-pulldown",
    "reverse-lunge",
    "russian-twist",
  ]),
  fullBody("three", "One leg at a time, with a push and a pull.", [
    "step-up",
    "incline-push-up",
    "face-pull",
    "glute-bridge",
    "dumbbell-curl",
  ]),
];

const SPLIT = [
  wellkin(
    "upper-body-basics",
    {
      name: "Upper body basics",
      level: "intermediate",
      description: "Two presses, two pulls and arms.",
    },
    [
      "barbell-bench-press",
      "barbell-bent-over-row",
      "dumbbell-shoulder-press",
      "chin-up",
      "hammer-curl",
      "triceps-pushdown",
    ],
    [6, 10],
  ),
  wellkin(
    "lower-body-basics",
    { name: "Lower body basics", level: "intermediate", description: "Squat, hinge and calves." },
    [
      "barbell-back-squat",
      "barbell-romanian-deadlift",
      "dumbbell-bulgarian-split-squat",
      "barbell-hip-thrust",
      "standing-calf-raise",
    ],
    [6, 10],
  ),
];

/** The routines in Wellkin's groups, for every persona. */
export const groupedRoutines = (): SeedRoutine[] => [...FULL_BODY, ...SPLIT];

const idsOf = (routines: readonly SeedRoutine[]) => routines.map(({ id }) => id);

/** Wellkin's groups, for every persona. */
export const wellkinGroups = (): SeedRoutineGroup[] => [
  {
    id: routineSeedId("group:three-day-full-body"),
    name: "Three-day full body",
    level: "beginner",
    description:
      "Three routines that each work your upper and lower body, with different exercises each day.",
    routines: idsOf(FULL_BODY),
  },
  {
    id: routineSeedId("group:upper-and-lower-split"),
    name: "Upper and lower split",
    level: "intermediate",
    description: "One routine for your upper body and one for your lower body.",
    routines: idsOf(SPLIT),
  },
];
