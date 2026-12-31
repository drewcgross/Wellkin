import { EXERCISE } from "../../routines/story-exercises.fixtures.ts";
import type { AdministeredGroup, GroupRoutine } from "./groups-query.ts";

// Wellkin's groups of routines, and the routines they are made of, as the approved boards draw
// them: what each says of itself, without its steps.

const MINUTE_MS = 60_000;
const minutes = (value: number) => ({ value: value * MINUTE_MS, unit: "ms" as const });
const about = (low: number, high = low) => ({
  low: minutes(low),
  high: minutes(high),
  estimated: true,
});
/** A time its steps set, not an estimate. */
const set = (low: number, high = low) => ({ ...about(low, high), estimated: false });

const RETIRED_AT = "2026-12-01T08:00:00.000Z";
const idsFrom = (prefix: string) => {
  let made = 0;
  return () => {
    made += 1;
    return `01963d40-0000-7000-8000-${prefix}${String(made).padStart(9, "0")}`;
  };
};
const routineId = idsFrom("520");
const groupId = idsFrom("521");

function routine({
  works,
  helps,
  silent = [],
  setless = [],
  stretches = false,
  exercises,
  ready = true,
  isRetired = false,
  ...facts
}: Pick<GroupRoutine, "name" | "level" | "time"> & {
  exercises: number;
  /** Working sets by primary muscle, most first. */
  works: Readonly<Record<string, number>>;
  /** Secondary muscles. */
  helps: string[];
  /** The exercises that don't say what they work. */
  silent?: string[];
  /** The exercises it has no working sets of. */
  setless?: string[];
  /** Whether it only stretches. */
  stretches?: boolean;
  ready?: boolean;
  isRetired?: boolean;
}): GroupRoutine {
  const primary = Object.entries(works).map(([id, sets]) => ({ id, sets }));
  return {
    ...facts,
    id: routineId(),
    origin: "system",
    ready,
    hasRetiredExercise: false,
    activityCategories: [],
    exerciseCount: exercises,
    muscles: {
      stretches,
      primary,
      primarySets: primary.map(({ id, sets }) => ({ ids: [id], sets })),
      secondary: helps,
      unspecified: silent,
      uncounted: setless,
    },
    equipment: { needs: [], unspecified: [] },
    group: ready ? "mixed" : "not_ready",
    retiredAt: isRetired ? RETIRED_AT : null,
  };
}

export const ROUTINE = {
  boxingAndCore: routine({
    name: "Boxing and core",
    level: "intermediate",
    time: about(50),
    exercises: 4,
    works: { abdominals: 3, obliques: 3 },
    helps: ["shoulders"],
    silent: [EXERCISE.shadowboxing.id, EXERCISE.bandTwist.id],
    setless: [EXERCISE.shadowboxing.id],
  }),
  runAndWalkIntervals: routine({
    name: "Run and walk intervals",
    level: "beginner",
    time: about(50, 60),
    exercises: 2,
    works: {},
    helps: [],
    silent: [EXERCISE.running.id, EXERCISE.walking.id],
    setless: [EXERCISE.running.id, EXERCISE.walking.id],
  }),
  kettlebellsAndCardio: routine({
    name: "Kettlebells and cardio",
    level: "intermediate",
    time: about(50),
    exercises: 6,
    works: { glutes: 6, abdominals: 3, obliques: 3, quadriceps: 3, hamstrings: 3 },
    helps: ["shoulders", "forearms", "lower-back", "adductors"],
    silent: [EXERCISE.indoorRowing.id, EXERCISE.running.id],
    setless: [EXERCISE.indoorRowing.id, EXERCISE.running.id],
  }),
  pressDay: routine({
    name: "Press day",
    level: null,
    time: about(15),
    exercises: 3,
    works: { shoulders: 3, chest: 3, triceps: 3 },
    helps: ["traps"],
    isRetired: true,
  }),
  fullBodyOne: routine({
    name: "Full body one",
    level: "beginner",
    time: about(30),
    exercises: 4,
    works: { chest: 3, abdominals: 3, "upper-back": 3, lats: 3, glutes: 3, quadriceps: 3 },
    helps: ["shoulders", "biceps", "triceps", "forearms", "obliques", "adductors", "hamstrings"],
  }),
  fullBodyTwo: routine({
    name: "Full body two",
    level: "beginner",
    time: about(30),
    exercises: 4,
    works: { shoulders: 6, "upper-back": 3, glutes: 3, hamstrings: 3, "lower-back": 2 },
    helps: ["traps", "triceps", "adductors"],
  }),
  fullBodyThree: routine({
    name: "Full body three",
    level: "beginner",
    time: about(30),
    exercises: 4,
    works: { chest: 3, forearms: 3, glutes: 3, quadriceps: 3, obliques: 2 },
    helps: ["shoulders", "biceps", "triceps", "abdominals", "adductors", "hamstrings"],
  }),
  upperBodyStrength: routine({
    name: "Upper body strength",
    level: "intermediate",
    time: about(50),
    exercises: 4,
    works: { lats: 7, chest: 4, triceps: 4, "upper-back": 4, shoulders: 3 },
    helps: ["traps", "biceps", "forearms", "lower-back"],
  }),
  lowerBodyStrength: routine({
    name: "Lower body strength",
    level: "intermediate",
    time: about(40),
    exercises: 4,
    works: { glutes: 7, quadriceps: 4, abdominals: 3, hamstrings: 3, calves: 3 },
    helps: ["traps", "obliques", "lower-back", "hip-flexors", "adductors"],
  }),
  upperBodyForRunners: routine({
    name: "Upper body for runners",
    level: "beginner",
    time: about(25),
    exercises: 4,
    works: { shoulders: 3, chest: 3, "upper-back": 3, lats: 3, abdominals: 2 },
    helps: ["traps", "biceps", "triceps", "forearms", "obliques"],
  }),
  hipsAndCore: routine({
    name: "Hips and core",
    level: "beginner",
    time: about(25),
    exercises: 4,
    works: { abductors: 6, abdominals: 3, obliques: 3, "lower-back": 3 },
    helps: ["shoulders", "glutes"],
  }),
  backAndCore: routine({
    name: "Back and core",
    level: "beginner",
    time: about(20),
    exercises: 3,
    works: { abdominals: 6, "lower-back": 6 },
    helps: ["shoulders", "obliques", "glutes"],
  }),
  deadliftDay: routine({
    name: "Deadlift day",
    level: "advanced",
    time: about(45),
    exercises: 3,
    works: { "lower-back": 5, glutes: 5, hamstrings: 5, forearms: 3, "upper-back": 3, lats: 3 },
    helps: ["traps", "shoulders", "biceps", "abdominals", "quadriceps"],
  }),
  machinesAndCurls: routine({
    name: "Machines and curls",
    level: "beginner",
    time: about(35),
    exercises: 5,
    works: { glutes: 4, quadriceps: 4, chest: 3, lats: 3, biceps: 2 },
    helps: [
      "shoulders",
      "triceps",
      "forearms",
      "abdominals",
      "upper-back",
      "adductors",
      "hamstrings",
      "calves",
    ],
  }),
  armsAndShoulders: routine({
    name: "Arms and shoulders",
    level: "beginner",
    time: about(25),
    exercises: 4,
    works: { shoulders: 6, biceps: 3, forearms: 2 },
    helps: ["traps", "triceps"],
  }),
  bodyweightCircuit: routine({
    name: "Bodyweight circuit",
    level: "beginner",
    time: about(25),
    exercises: 5,
    works: { abdominals: 6, glutes: 6, quadriceps: 6, chest: 3 },
    helps: ["shoulders", "triceps", "obliques", "adductors", "hamstrings", "calves"],
  }),
  coreBasics: routine({
    name: "Core basics",
    level: "beginner",
    time: about(20),
    exercises: 3,
    works: { abdominals: 6, obliques: 3, "lower-back": 3 },
    helps: ["shoulders", "glutes"],
  }),
  twelveStationCircuit: routine({
    name: "Twelve-station circuit",
    level: "intermediate",
    time: about(40),
    exercises: 12,
    works: {
      glutes: 10,
      obliques: 4,
      quadriceps: 4,
      shoulders: 2,
      chest: 2,
      biceps: 2,
      triceps: 2,
      "upper-back": 2,
      lats: 2,
      hamstrings: 2,
    },
    helps: ["traps", "forearms", "abdominals", "lower-back", "adductors"],
  }),
  firstRuns: routine({
    name: "First runs",
    level: "beginner",
    time: set(34),
    exercises: 2,
    works: {},
    helps: [],
    silent: [EXERCISE.running.id, EXERCISE.walking.id],
    setless: [EXERCISE.running.id, EXERCISE.walking.id],
  }),
  easyRun: routine({
    name: "Easy run",
    level: "beginner",
    time: set(35, 45),
    exercises: 1,
    works: {},
    helps: [],
    silent: [EXERCISE.running.id],
    setless: [EXERCISE.running.id],
  }),
  hipAndShoulderMobility: routine({
    name: "Hip and shoulder mobility",
    level: "beginner",
    time: about(15),
    exercises: 5,
    works: { shoulders: 4, "hip-flexors": 4, glutes: 2 },
    helps: ["upper-back", "quadriceps", "hamstrings"],
    stretches: true,
    setless: [
      EXERCISE.frontToBackLegSwing.id,
      EXERCISE.kneelingHipFlexorStretch.id,
      EXERCISE.pigeonPose.id,
      EXERCISE.crossBodyShoulderStretch.id,
      EXERCISE.armCircles.id,
    ],
  }),
  upperBodyTwo: routine({
    name: "Upper body two",
    level: "intermediate",
    time: about(50),
    exercises: 4,
    works: { lats: 7, chest: 4, triceps: 4, "upper-back": 4, shoulders: 3 },
    helps: ["traps", "biceps", "forearms", "lower-back"],
    isRetired: true,
  }),
  lowerBodyTwo: routine({
    name: "Lower body two",
    level: "intermediate",
    time: null,
    exercises: 3,
    works: { abdominals: 3, glutes: 3, hamstrings: 3, calves: 3 },
    helps: ["traps", "obliques", "lower-back", "hip-flexors", "adductors"],
    ready: false,
  }),
  trunkStability: routine({
    name: "Trunk stability with loaded carries and anti-rotation holds",
    level: "beginner",
    time: about(20),
    exercises: 3,
    works: { abdominals: 6, "lower-back": 6 },
    helps: ["shoulders", "obliques", "glutes"],
  }),
  barbellBasicsOne: routine({
    name: "Barbell basics one",
    level: "beginner",
    time: about(50),
    exercises: 4,
    works: { lats: 7, chest: 4, triceps: 4, "upper-back": 4, shoulders: 3 },
    helps: ["traps", "biceps", "forearms", "lower-back"],
    isRetired: true,
  }),
  barbellBasicsTwo: routine({
    name: "Barbell basics two",
    level: "beginner",
    time: about(40),
    exercises: 4,
    works: { glutes: 7, quadriceps: 4, abdominals: 3, hamstrings: 3, calves: 3 },
    helps: ["traps", "obliques", "lower-back", "hip-flexors", "adductors"],
    isRetired: true,
  }),
} as const satisfies Record<string, GroupRoutine>;

function group({
  isRetired = false,
  ...facts
}: Pick<AdministeredGroup, "name" | "level" | "description" | "routines"> & {
  isRetired?: boolean;
}): Omit<AdministeredGroup, "visible"> {
  return { ...facts, id: groupId(), retiredAt: isRetired ? RETIRED_AT : null, version: 1 };
}
/** A group as stories keep it: whether users see it follows from its routines. */
export type StoredGroup = ReturnType<typeof group>;

export const GROUP = {
  alongsideRunning: group({
    name: "Alongside running",
    level: "beginner",
    description: "No squats, lunges or calf raises.",
    routines: [ROUTINE.upperBodyForRunners, ROUTINE.hipsAndCore],
  }),
  barbellBasics: group({
    name: "Barbell basics",
    level: "beginner",
    description: null,
    routines: [ROUTINE.barbellBasicsOne, ROUTINE.barbellBasicsTwo],
  }),
  fullRotation: group({
    name: "Full strength and conditioning rotation for experienced lifters",
    level: "advanced",
    description:
      "Twelve routines for four weeks of varied training.\nStart anywhere: each one stands alone.",
    routines: [
      ROUTINE.deadliftDay,
      ROUTINE.upperBodyStrength,
      ROUTINE.easyRun,
      ROUTINE.lowerBodyStrength,
      ROUTINE.backAndCore,
      ROUTINE.bodyweightCircuit,
      ROUTINE.machinesAndCurls,
      ROUTINE.trunkStability,
      ROUTINE.twelveStationCircuit,
      ROUTINE.hipAndShoulderMobility,
      ROUTINE.firstRuns,
      ROUTINE.armsAndShoulders,
    ],
  }),
  mixedConditioning: group({
    name: "Mixed conditioning",
    level: "intermediate",
    description: "Lifting, cardio and boxing in one group.",
    routines: [ROUTINE.kettlebellsAndCardio, ROUTINE.boxingAndCore, ROUTINE.bodyweightCircuit],
  }),
  runningRoutines: group({
    name: "Running routines",
    level: "beginner",
    description: null,
    routines: [ROUTINE.firstRuns, ROUTINE.easyRun, ROUTINE.runAndWalkIntervals],
  }),
  mobility: group({
    name: "Mobility",
    level: null,
    description: null,
    routines: [ROUTINE.hipAndShoulderMobility],
  }),
  shortOnTime: group({
    name: "Short on time",
    level: "beginner",
    description: null,
    routines: [ROUTINE.backAndCore, ROUTINE.hipsAndCore, ROUTINE.coreBasics],
    isRetired: true,
  }),
  strengthBasics: group({
    name: "Strength basics",
    level: "intermediate",
    description: "Whole-body strength, then more for the upper body.",
    routines: [ROUTINE.fullBodyOne, ROUTINE.upperBodyTwo, ROUTINE.upperBodyStrength],
  }),
  threeDayFullBody: group({
    name: "Three-day full body",
    level: "beginner",
    description:
      "Three routines that each work your upper and lower body, with different exercises each day.",
    routines: [ROUTINE.fullBodyOne, ROUTINE.fullBodyTwo, ROUTINE.fullBodyThree],
  }),
  upperAndLowerRotation: group({
    name: "Upper and lower rotation",
    level: "intermediate",
    description: null,
    routines: [
      ROUTINE.upperBodyStrength,
      ROUTINE.lowerBodyStrength,
      ROUTINE.upperBodyTwo,
      ROUTINE.lowerBodyTwo,
    ],
  }),
  upperAndLowerSplit: group({
    name: "Upper and lower split",
    level: "intermediate",
    description: "One upper body routine and one lower body routine, with heavier loads.",
    routines: [ROUTINE.upperBodyStrength, ROUTINE.lowerBodyStrength],
  }),
} as const satisfies Record<string, StoredGroup>;
