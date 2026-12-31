import { PaceBasis } from "@wellkin/core";
import { ACTIVITIES } from "../../../seed.ts";
import { ActivityKind } from "../../routine/activity-kind.ts";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import type { MusclesOfExercise } from "../../routine/routine-muscles.ts";
import type { RoutineExercise } from "./routines-query.ts";

/** An exercise a story's routines use: as a read gives it, and what decides grouping and targets. */
export interface StoryExercise extends RoutineExercise, MusclesOfExercise {
  meaning: AdoptedMeaning;
}

let made = 0;
const nextId = () => `01963d40-0000-7000-8000-0000000005${String(++made).padStart(2, "0")}`;

const KIND = {
  strength: ActivityKind.Strength,
  cardio: ActivityKind.Cardio,
  mobility: ActivityKind.Mobility,
  martialArts: ActivityKind.Other,
} as const;

const item = (id: number, name: string) => ({
  id: `01963d40-0000-7000-8000-0000000001${id}`,
  name,
  retired: false,
});

/** The equipment the boards' exercises need. */
export const EQUIPMENT = {
  barbell: item(41, "Barbell"),
  "squat-rack": item(42, "Squat rack"),
  "adjustable-squat-stand": item(43, "Adjustable squat stand"),
  dumbbells: item(44, "Dumbbells"),
  kettlebells: item(45, "Kettlebells"),
  bench: item(46, "Bench"),
  "adjustable-bench": item(47, "Adjustable bench"),
  "elevated-surface": item(48, "Elevated surface"),
  "pull-up-bar": item(49, "Pull-up bar"),
  "leg-press-machine": item(50, "Leg press machine"),
  "lat-pulldown-machine": item(51, "Lat pulldown machine"),
  "cable-station": item(52, "Cable station"),
  "rowing-machine": item(53, "Rowing machine"),
} as const;

/** What the boards' user has listed. */
export const LISTED = [
  EQUIPMENT.barbell,
  EQUIPMENT.dumbbells,
  EQUIPMENT.kettlebells,
  EQUIPMENT.bench,
  EQUIPMENT["adjustable-squat-stand"],
  EQUIPMENT["pull-up-bar"],
];

interface Options {
  activity?: keyof typeof KIND;
  unilateral?: boolean;
  retired?: boolean;
  loadBasis?: AdoptedMeaning["loadBasis"];
  paceBasis?: PaceBasis;
  secondary?: string[];
  /** Its needs, each a list of alternatives; null when it doesn't say, and none by default. */
  equipment?: (keyof typeof EQUIPMENT)[][] | null;
}

const requirementOf = (needs: Options["equipment"]): RoutineExercise["equipmentRequirement"] => {
  if (needs === null) return { kind: "unknown" };
  return needs === undefined
    ? { kind: "none" }
    : { kind: "needs", needs: needs.map((need) => need.map((key) => EQUIPMENT[key])) };
};

const exercise = (
  name: string,
  primary: string[],
  {
    activity = "strength",
    unilateral = false,
    retired = false,
    loadBasis = null,
    paceBasis = PaceBasis.KilometerOrMile,
    secondary = [],
    equipment,
  }: Options = {},
): StoryExercise => ({
  id: nextId(),
  state: retired ? "retired" : "current",
  version: 1,
  name,
  activityCategory: ACTIVITIES[activity],
  activityKind: KIND[activity],
  paceBasis,
  equipmentRequirement: requirementOf(equipment),
  muscleGroups: { primary, secondary },
  meaning: {
    performanceFields: [],
    laterality: unilateral ? "unilateral" : "bilateral",
    loadBasis,
    distanceScale: paceBasis === PaceBasis.KilometerOrMile ? "long" : "short",
  },
});

/** The exercises the approved boards' routines use. */
export const EXERCISE = {
  armCircles: exercise("Arm circles", ["shoulders"], {
    activity: "mobility",
    secondary: ["upper-back"],
  }),
  bandTwist: exercise("Band twist", [], { equipment: null }),
  barbellBackSquat: exercise("Barbell back squat", ["glutes", "quadriceps"], {
    secondary: ["lower-back", "adductors", "hamstrings"],
    equipment: [["barbell"], ["squat-rack", "adjustable-squat-stand"]],
  }),
  barbellBenchPress: exercise("Barbell bench press", ["chest", "triceps"], {
    secondary: ["shoulders"],
    equipment: [["barbell"], ["bench", "adjustable-bench"], ["adjustable-squat-stand"]],
  }),
  barbellBentOverRow: exercise("Barbell bent-over row", ["upper-back", "lats"], {
    secondary: ["shoulders", "biceps", "forearms", "lower-back"],
    equipment: [["barbell"]],
  }),
  barbellDeadlift: exercise("Barbell deadlift", ["lower-back", "glutes", "hamstrings"], {
    secondary: ["traps", "forearms", "lats", "quadriceps"],
    equipment: [["barbell"]],
  }),
  barbellOverheadPress: exercise("Barbell overhead press", ["shoulders"], {
    secondary: ["traps", "triceps"],
    equipment: [["barbell"], ["squat-rack", "adjustable-squat-stand"]],
  }),
  barbellRomanianDeadlift: exercise("Barbell Romanian deadlift", ["glutes", "hamstrings"], {
    secondary: ["traps", "lower-back", "adductors"],
    equipment: [["barbell"]],
  }),
  benchDip: exercise("Bench dip", ["triceps"], {
    secondary: ["shoulders", "chest"],
    equipment: [["bench", "adjustable-bench", "elevated-surface"]],
  }),
  birdDog: exercise("Bird dog", ["abdominals", "lower-back"], {
    secondary: ["shoulders", "obliques", "glutes"],
  }),
  bodyweightSquat: exercise("Bodyweight squat", ["glutes", "quadriceps"], {
    secondary: ["abdominals", "adductors", "hamstrings", "calves"],
  }),
  chinUp: exercise("Chin-up", ["lats"], {
    secondary: ["biceps", "forearms", "upper-back"],
    equipment: [["pull-up-bar"]],
  }),
  clamshell: exercise("Clamshell", ["abductors"], { unilateral: true, secondary: ["glutes"] }),
  crossBodyShoulderStretch: exercise("Cross-body shoulder stretch", ["shoulders"], {
    activity: "mobility",
    unilateral: true,
  }),
  dumbbellBenchPress: exercise("Dumbbell bench press", ["chest"], {
    secondary: ["shoulders", "triceps"],
    equipment: [["dumbbells"], ["bench", "adjustable-bench"]],
  }),
  dumbbellCurl: exercise("Dumbbell curl", ["biceps"], {
    secondary: ["forearms"],
    equipment: [["dumbbells"]],
  }),
  dumbbellLateralRaise: exercise("Dumbbell lateral raise", ["shoulders"], {
    secondary: ["traps"],
    equipment: [["dumbbells"]],
  }),
  dumbbellReverseFly: exercise("Dumbbell reverse fly", ["shoulders", "upper-back"], {
    secondary: ["traps"],
    equipment: [["dumbbells"]],
  }),
  dumbbellRomanianDeadlift: exercise("Dumbbell Romanian deadlift", ["glutes", "hamstrings"], {
    secondary: ["traps", "lower-back", "adductors"],
    equipment: [["dumbbells"]],
  }),
  dumbbellShoulderPress: exercise("Dumbbell shoulder press", ["shoulders"], {
    secondary: ["traps", "triceps"],
    equipment: [["dumbbells"]],
  }),
  dumbbellUprightRow: exercise("Dumbbell upright row", ["traps", "shoulders"], {
    retired: true,
    equipment: [["dumbbells"]],
  }),
  dumbbellWalkingLunge: exercise("Dumbbell walking lunge", ["glutes", "quadriceps"], {
    secondary: ["adductors", "hamstrings"],
    equipment: [["dumbbells"]],
  }),
  farmersCarry: exercise("Farmer's carry", ["forearms"], {
    secondary: ["traps", "abdominals", "lower-back"],
    equipment: [["dumbbells", "kettlebells"]],
  }),
  frontToBackLegSwing: exercise("Front-to-back leg swing", [], {
    activity: "mobility",
    unilateral: true,
    secondary: ["hip-flexors", "hamstrings"],
  }),
  gluteBridge: exercise("Glute bridge", ["glutes"], {
    secondary: ["abdominals", "lower-back", "adductors", "hamstrings"],
  }),
  gobletSquat: exercise("Goblet squat", ["glutes", "quadriceps"], {
    loadBasis: "per_implement",
    secondary: ["abdominals", "adductors", "hamstrings"],
    equipment: [["dumbbells", "kettlebells"]],
  }),
  hammerCurl: exercise("Hammer curl", ["forearms"], {
    secondary: ["biceps"],
    equipment: [["dumbbells"]],
  }),
  hangingKneeRaise: exercise("Hanging knee raise", ["abdominals"], {
    secondary: ["obliques", "hip-flexors"],
    equipment: [["pull-up-bar"]],
  }),
  hiking: exercise("Hiking", [], { activity: "cardio" }),
  inclinePushUp: exercise("Incline push-up", ["chest"], {
    secondary: ["shoulders", "triceps", "abdominals"],
    equipment: [["bench", "adjustable-bench", "elevated-surface"]],
  }),
  indoorRowing: exercise("Indoor rowing", [], {
    activity: "cardio",
    paceBasis: PaceBasis.FiveHundredMeters,
    equipment: [["rowing-machine"]],
  }),
  kettlebellSwing: exercise("Kettlebell swing", ["glutes", "hamstrings"], {
    secondary: ["forearms", "abdominals", "lower-back", "quadriceps"],
    equipment: [["kettlebells"]],
  }),
  kneelingHipFlexorStretch: exercise("Kneeling hip flexor stretch", ["hip-flexors"], {
    activity: "mobility",
    unilateral: true,
    secondary: ["quadriceps"],
  }),
  latPulldown: exercise("Lat pulldown", ["lats"], {
    secondary: ["biceps", "forearms", "upper-back"],
    equipment: [["lat-pulldown-machine", "cable-station"]],
  }),
  legPress: exercise("Leg press", ["glutes", "quadriceps"], {
    secondary: ["adductors", "hamstrings"],
    equipment: [["leg-press-machine"]],
  }),
  pigeonPose: exercise("Pigeon pose", ["glutes", "hip-flexors"], {
    activity: "mobility",
    unilateral: true,
  }),
  overheadDumbbellTricepsExtension: exercise("Overhead dumbbell triceps extension", ["triceps"], {
    equipment: [["dumbbells"]],
  }),
  plank: exercise("Plank", ["abdominals"], { secondary: ["shoulders", "obliques"] }),
  pushUp: exercise("Push-up", ["chest"], { secondary: ["shoulders", "triceps", "abdominals"] }),
  reverseLunge: exercise("Reverse lunge", ["glutes", "quadriceps"], {
    secondary: ["adductors", "hamstrings"],
  }),
  running: exercise("Running", [], { activity: "cardio" }),
  russianTwist: exercise("Russian twist", ["obliques"], { secondary: ["abdominals"] }),
  shadowboxing: exercise("Shadowboxing", [], { activity: "martialArts" }),
  sideLyingLegRaise: exercise("Side-lying leg raise", ["abductors"], { unilateral: true }),
  sidePlank: exercise("Side plank", ["obliques"], {
    unilateral: true,
    secondary: ["shoulders", "abdominals", "glutes"],
  }),
  singleArmDumbbellRow: exercise("Single-arm dumbbell row", ["upper-back", "lats"], {
    unilateral: true,
    secondary: ["shoulders", "biceps", "forearms"],
    equipment: [["dumbbells"], ["bench", "adjustable-bench", "elevated-surface"]],
  }),
  singleLegCalfRaise: exercise("Single-leg calf raise", ["calves"], { unilateral: true }),
  standingCalfRaise: exercise("Standing calf raise", [], { secondary: ["calves"] }),
  stepUp: exercise("Step-up", ["glutes"], {
    unilateral: true,
    secondary: ["quadriceps"],
    equipment: [["bench", "adjustable-bench", "elevated-surface"]],
  }),
  suitcaseCarry: exercise("Suitcase carry", ["obliques"], {
    unilateral: true,
    secondary: ["forearms", "abdominals"],
    equipment: [["dumbbells", "kettlebells"]],
  }),
  superman: exercise("Superman", ["lower-back"], { secondary: ["shoulders", "glutes"] }),
  vUp: exercise("V-up", ["abdominals"]),
  walking: exercise("Walking", [], { activity: "cardio" }),
  /** Removed outside the app: its steps still name it, but nothing about it can be read. */
  removed: {
    ...exercise("", [], { equipment: null }),
    state: "removed",
    name: null,
    activityCategory: null,
    activityKind: null,
  },
} satisfies Record<string, StoryExercise>;
