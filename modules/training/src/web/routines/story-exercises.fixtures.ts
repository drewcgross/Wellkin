import { PaceBasis } from "@wellkin/core";
import { ACTIVITIES } from "../../../seed.ts";
import { ActivityKind } from "../../routine/activity-kind.ts";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import type { GroupedExercise } from "../../routine/routine-group.ts";
import type { RoutineExercise } from "./routines-query.ts";

/** An exercise a story's routines use: as a read gives it, and what decides grouping and targets. */
export interface StoryExercise extends RoutineExercise, GroupedExercise {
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

const exercise = (
  name: string,
  primaryMuscleGroups: string[],
  {
    activity = "strength",
    unilateral = false,
    paceBasis = PaceBasis.KilometerOrMile,
  }: { activity?: keyof typeof KIND; unilateral?: boolean; paceBasis?: PaceBasis } = {},
): StoryExercise => ({
  id: nextId(),
  state: "current",
  name,
  activityCategory: ACTIVITIES[activity],
  activityKind: KIND[activity],
  paceBasis,
  primaryMuscleGroups,
  meaning: {
    performanceFields: [],
    laterality: unilateral ? "unilateral" : "bilateral",
    loadBasis: null,
    distanceScale: paceBasis === PaceBasis.KilometerOrMile ? "long" : "short",
  },
});

/** The exercises the approved boards' routines use. */
export const EXERCISE = {
  armCircles: exercise("Arm circles", ["shoulders"], { activity: "mobility" }),
  bandTwist: exercise("Band twist", []),
  barbellBackSquat: exercise("Barbell back squat", ["glutes", "quadriceps"]),
  barbellBenchPress: exercise("Barbell bench press", ["chest", "triceps"]),
  barbellBentOverRow: exercise("Barbell bent-over row", ["upper-back", "lats"]),
  barbellDeadlift: exercise("Barbell deadlift", ["lower-back", "glutes", "hamstrings"]),
  barbellOverheadPress: exercise("Barbell overhead press", ["shoulders"]),
  barbellRomanianDeadlift: exercise("Barbell Romanian deadlift", ["glutes", "hamstrings"]),
  benchDip: exercise("Bench dip", ["triceps"]),
  birdDog: exercise("Bird dog", ["abdominals", "lower-back"]),
  bodyweightSquat: exercise("Bodyweight squat", ["glutes", "quadriceps"]),
  chinUp: exercise("Chin-up", ["lats"]),
  clamshell: exercise("Clamshell", ["abductors"], { unilateral: true }),
  crossBodyShoulderStretch: exercise("Cross-body shoulder stretch", ["shoulders"], {
    activity: "mobility",
    unilateral: true,
  }),
  dumbbellBenchPress: exercise("Dumbbell bench press", ["chest"]),
  dumbbellCurl: exercise("Dumbbell curl", ["biceps"]),
  dumbbellLateralRaise: exercise("Dumbbell lateral raise", ["shoulders"]),
  dumbbellReverseFly: exercise("Dumbbell reverse fly", ["shoulders", "upper-back"]),
  dumbbellRomanianDeadlift: exercise("Dumbbell Romanian deadlift", ["glutes", "hamstrings"]),
  dumbbellShoulderPress: exercise("Dumbbell shoulder press", ["shoulders"]),
  dumbbellUprightRow: exercise("Dumbbell upright row", ["traps", "shoulders"]),
  dumbbellWalkingLunge: exercise("Dumbbell walking lunge", ["glutes", "quadriceps"]),
  farmersCarry: exercise("Farmer's carry", ["forearms"]),
  frontToBackLegSwing: exercise("Front-to-back leg swing", [], {
    activity: "mobility",
    unilateral: true,
  }),
  gluteBridge: exercise("Glute bridge", ["glutes"]),
  gobletSquat: exercise("Goblet squat", ["glutes", "quadriceps"]),
  hammerCurl: exercise("Hammer curl", ["forearms"]),
  hangingKneeRaise: exercise("Hanging knee raise", ["abdominals"]),
  hiking: exercise("Hiking", [], { activity: "cardio" }),
  inclinePushUp: exercise("Incline push-up", ["chest"]),
  indoorRowing: exercise("Indoor rowing", [], {
    activity: "cardio",
    paceBasis: PaceBasis.FiveHundredMeters,
  }),
  kettlebellSwing: exercise("Kettlebell swing", ["glutes", "hamstrings"]),
  kneelingHipFlexorStretch: exercise("Kneeling hip flexor stretch", ["hip-flexors"], {
    activity: "mobility",
    unilateral: true,
  }),
  latPulldown: exercise("Lat pulldown", ["lats"]),
  legPress: exercise("Leg press", ["glutes", "quadriceps"]),
  pigeonPose: exercise("Pigeon pose", ["glutes", "hip-flexors"], {
    activity: "mobility",
    unilateral: true,
  }),
  plank: exercise("Plank", ["abdominals"]),
  pushUp: exercise("Push-up", ["chest"]),
  reverseLunge: exercise("Reverse lunge", ["glutes", "quadriceps"]),
  running: exercise("Running", [], { activity: "cardio" }),
  russianTwist: exercise("Russian twist", ["obliques"]),
  shadowboxing: exercise("Shadowboxing", [], { activity: "martialArts" }),
  sideLyingLegRaise: exercise("Side-lying leg raise", ["abductors"], { unilateral: true }),
  sidePlank: exercise("Side plank", ["obliques"], { unilateral: true }),
  singleArmDumbbellRow: exercise("Single-arm dumbbell row", ["upper-back", "lats"], {
    unilateral: true,
  }),
  singleLegCalfRaise: exercise("Single-leg calf raise", ["calves"], { unilateral: true }),
  standingCalfRaise: exercise("Standing calf raise", []),
  stepUp: exercise("Step-up", ["glutes"], { unilateral: true }),
  suitcaseCarry: exercise("Suitcase carry", ["obliques"], { unilateral: true }),
  superman: exercise("Superman", ["lower-back"]),
  vUp: exercise("V-up", ["abdominals"]),
  walking: exercise("Walking", [], { activity: "cardio" }),
  /** Removed outside the app: its steps still name it, but nothing about it can be read. */
  removed: {
    ...exercise("", []),
    state: "removed",
    name: null,
    activityCategory: null,
    activityKind: null,
  },
} satisfies Record<string, StoryExercise>;
