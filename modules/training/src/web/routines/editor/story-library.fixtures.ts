import { PaceBasis } from "@wellkin/core";
import { ACTIVITIES, exerciseOf } from "../../../../seed.ts";
import { ActivityKind } from "../../../routine/activity-kind.ts";
import type { Exercise } from "../../exercises-query.ts";
import type { StoryExercise } from "../story-exercises.fixtures.ts";

// The exercise library the editor's boards draw: 140 exercises, those they name and stand-ins.

const REPS_AND_LOAD = ["repetitions", "hold", "load", "reps-in-reserve"];
const REPS_OR_TIME = ["repetitions", "hold", "reps-in-reserve"];
const HOLD = ["hold"];
const CARDIO = ["distance", "duration"];

type Options = Partial<Pick<Exercise, "activityCategory" | "laterality" | "loadBasis">>;

let made = 0;
const exercise = (name: string, performanceFields: string[], options: Options = {}): Exercise =>
  exerciseOf({
    id: `01963d40-0000-7000-8000-${String(600_000 + ++made).padStart(12, "0")}`,
    name,
    performanceFields,
    distanceScale: performanceFields.includes("distance") ? "long" : null,
    version: 3,
    ...options,
  });

const cardio = { activityCategory: ACTIVITIES.cardio };
const mobility = { activityCategory: ACTIVITIES.mobility, laterality: "unilateral" } as const;

export const EX = {
  backExtension: exercise("Back extension", REPS_OR_TIME),
  bandAssistedPullUp: exercise("Band-assisted pull-up", REPS_OR_TIME),
  bandedLateralWalk: exercise("Banded lateral walk", REPS_OR_TIME),
  bandedPallofPress: exercise("Banded Pallof press", REPS_OR_TIME),
  backSquat: exercise("Barbell back squat", REPS_AND_LOAD),
  benchPress: exercise("Barbell bench press", REPS_AND_LOAD),
  bentOverRow: exercise("Barbell bent-over row", REPS_AND_LOAD),
  curl: exercise("Barbell curl", REPS_AND_LOAD),
  deadlift: exercise("Barbell deadlift", REPS_AND_LOAD),
  hipThrust: exercise("Barbell hip thrust", REPS_AND_LOAD),
  deadHang: exercise("Dead hang", HOLD),
  splitSquat: exercise("Dumbbell Bulgarian split squat", REPS_AND_LOAD),
  gobletSquat: exercise("Goblet squat", REPS_AND_LOAD),
  kettlebellSwing: exercise("Kettlebell swing", REPS_AND_LOAD),
  plank: exercise("Plank", HOLD),
  pushUp: exercise("Push-up", REPS_OR_TIME),
  run: exercise("Run", CARDIO, cardio),
  trackRun: exercise("Track run", CARDIO, cardio),
  walk: exercise("Walk", CARDIO, cardio),
  hamstringStretch: exercise("Hamstring stretch", HOLD, mobility),
  legSwing: exercise("Leg swing", ["repetitions", "reps-in-reserve"], mobility),
};

/** The exercises only the board of long names uses, which the library doesn't list. */
export const LONG = {
  press: exercise(
    "Half-kneeling single-arm dumbbell overhead press with band-resisted external rotation",
    REPS_AND_LOAD,
  ),
  row: exercise("Chest-supported dumbbell row with a two-second pause", REPS_AND_LOAD),
  splitSquat: exercise("Dumbbell Bulgarian split squat with the front foot raised", REPS_AND_LOAD, {
    laterality: "unilateral",
  }),
};

/** Stand-ins after an activity's named exercises, to make up `count`. */
const standIns = (activity: keyof typeof ACTIVITIES, fields: string[], count: number) =>
  Array.from({ length: count }, (_, at) =>
    exercise(`${ACTIVITIES[activity].name} exercise ${at + 1}`, fields, {
      activityCategory: ACTIVITIES[activity],
    }),
  );

/** By name, as the server lists them. */
export const LIBRARY: readonly Exercise[] = [
  ...Object.values(EX),
  ...standIns("strength", REPS_AND_LOAD, 58),
  ...standIns("cardio", CARDIO, 15),
  ...standIns("mobility", HOLD, 24),
  ...standIns("balance", HOLD, 9),
  ...standIns("sport", HOLD, 13),
].toSorted((a, b) => a.name.localeCompare(b.name, "en-US", { numeric: true }));

/** The exercises the boards draw as favourites. */
export const FAVOURITES = [EX.backSquat.id, EX.plank.id, EX.pushUp.id];

const BY_ID = new Map([...LIBRARY, ...Object.values(LONG)].map((each) => [each.id, each]));

const kindOf = ({ activityCategory }: Exercise) =>
  activityCategory?.id === ACTIVITIES.cardio.id
    ? ActivityKind.Cardio
    : activityCategory?.id === ACTIVITIES.mobility.id
      ? ActivityKind.Mobility
      : ActivityKind.Strength;

/** The exercise with `id` as a routine is read with it. */
export function usedExercise(id: string): StoryExercise | undefined {
  const found = BY_ID.get(id);
  if (!found) return undefined;
  const { performanceFields, laterality, loadBasis, distanceScale } = found;
  return {
    id,
    state: "current",
    name: found.name,
    activityCategory: found.activityCategory,
    activityKind: kindOf(found),
    paceBasis: PaceBasis.KilometerOrMile,
    equipmentRequirement: found.equipmentRequirement,
    muscleGroups: found.muscleGroups,
    meaning: { performanceFields, laterality, loadBasis, distanceScale },
  };
}
