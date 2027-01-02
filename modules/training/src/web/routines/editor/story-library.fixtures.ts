import { PaceBasis } from "@wellkin/core";
import { ACTIVITIES, exerciseOf } from "../../../../seed.ts";
import { byName } from "../../../by-name.ts";
import type { Exercise } from "../../exercises-query.ts";
import { EQUIPMENT, type StoryExercise } from "../story-exercises.fixtures.ts";

// The exercise library the editor's boards draw: 140 exercises, those they name and stand-ins.

const REPS_AND_LOAD = ["repetitions", "hold", "load", "reps-in-reserve"];
const REPS_OR_TIME = ["repetitions", "hold", "reps-in-reserve"];
const HOLD = ["hold"];
const CARDIO = ["distance", "duration"];

type Options = Partial<
  Pick<
    Exercise,
    | "activityCategory"
    | "description"
    | "distanceScale"
    | "equipmentRequirement"
    | "family"
    | "laterality"
    | "loadBasis"
    | "muscleGroups"
    | "paceBasis"
    | "retiredAt"
  >
>;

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

const item = (id: number, name: string) => ({
  id: `01963d40-0000-7000-8000-000000000${id}`,
  name,
  retired: false,
});
const BENCH = item(161, "Back extension bench");
const BAND = item(162, "Resistance band");
const needs = (...items: { id: string; name: string; retired: boolean }[]) => ({
  equipmentRequirement: { kind: "needs" as const, needs: items.map((one) => [one]) },
});
const barbell = needs(EQUIPMENT.barbell);
const band = needs(BAND);
const squats = { family: item(361, "Squat") };
const pullUps = { family: item(362, "Pull-up") };

const cardio = { activityCategory: ACTIVITIES.cardio };
const mobility = { activityCategory: ACTIVITIES.mobility, laterality: "unilateral" } as const;

export const EX = {
  backExtension: exercise("Back extension", REPS_OR_TIME, {
    description:
      "A hinge face down on a back extension bench with your legs anchored, lifting your upper body from hanging toward the floor to level with your legs.",
    muscleGroups: { primary: ["lower-back"], secondary: ["glutes", "hamstrings"] },
    ...needs(BENCH),
  }),
  bandAssistedPullUp: exercise("Band-assisted pull-up", REPS_OR_TIME, {
    ...pullUps,
    ...needs(BAND, EQUIPMENT["pull-up-bar"]),
  }),
  bandedLateralWalk: exercise("Banded lateral walk", REPS_OR_TIME, band),
  bandedPallofPress: exercise("Banded Pallof press", REPS_OR_TIME, band),
  backSquat: exercise("Barbell back squat", REPS_AND_LOAD, {
    ...squats,
    ...needs(EQUIPMENT.barbell, EQUIPMENT["adjustable-squat-stand"]),
  }),
  benchPress: exercise(
    "Barbell bench press",
    REPS_AND_LOAD,
    needs(EQUIPMENT.barbell, EQUIPMENT.bench),
  ),
  bentOverRow: exercise("Barbell bent-over row", REPS_AND_LOAD, barbell),
  curl: exercise("Barbell curl", REPS_AND_LOAD, barbell),
  deadlift: exercise("Barbell deadlift", REPS_AND_LOAD, barbell),
  hipThrust: exercise(
    "Barbell hip thrust",
    REPS_AND_LOAD,
    needs(EQUIPMENT.barbell, EQUIPMENT.bench),
  ),
  deadHang: exercise("Dead hang", HOLD),
  splitSquat: exercise("Dumbbell Bulgarian split squat", REPS_AND_LOAD, {
    ...squats,
    ...needs(EQUIPMENT.dumbbells, EQUIPMENT.bench),
  }),
  gobletSquat: exercise("Goblet squat", REPS_AND_LOAD, {
    ...squats,
    ...needs(EQUIPMENT.kettlebells),
  }),
  kettlebellSwing: exercise("Kettlebell swing", REPS_AND_LOAD, needs(EQUIPMENT.kettlebells)),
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

/** The exercises only the cardio boards use, which the library doesn't list. */
export const CARDIO_EX = {
  hike: exercise("Hike", CARDIO, cardio),
  easyRun: exercise("Easy run", CARDIO, cardio),
  rowing: exercise("Rowing", CARDIO, { ...cardio, paceBasis: PaceBasis.FiveHundredMeters }),
  swim: exercise("Freestyle swim", CARDIO, {
    ...cardio,
    distanceScale: "short",
    paceBasis: PaceBasis.HundredMetersOrYards,
  }),
  shadowboxing: exercise("Shadowboxing", ["duration"], {
    activityCategory: ACTIVITIES.martialArts,
  }),
  mobilityFlow: exercise("Mobility flow", ["duration"], mobility),
  weightedCarry: exercise("Farmer's carry", ["load", "distance", "duration"]),
};

/** The exercises only the boards of series use, which the library doesn't list. */
export const SERIES_EX = {
  bodyweightSquat: exercise("Bodyweight squat", REPS_OR_TIME),
  dumbbellBench: exercise("Dumbbell bench press", REPS_AND_LOAD),
  jumpingJack: exercise("Jumping jack", REPS_OR_TIME),
  mountainClimber: exercise("Mountain climber", REPS_OR_TIME),
  pullUp: exercise("Pull-up", REPS_OR_TIME),
  cableRow: exercise("Seated cable row", REPS_AND_LOAD),
  shoulderPress: exercise("Dumbbell shoulder press", REPS_AND_LOAD),
  singleLegBalance: exercise("Single-leg balance", HOLD, {
    activityCategory: ACTIVITIES.balance,
    laterality: "unilateral",
  }),
};

/** Exercises a routine still has though the library doesn't. */
export const GONE_EX = {
  uprightRow: exercise("Barbell upright row", REPS_AND_LOAD, {
    ...barbell,
    retiredAt: "2026-11-01T08:00:00.000Z",
  }),
  removed: exercise("Removed exercise", REPS_AND_LOAD),
};

/** Stand-ins after an activity's named exercises, to make up `count`. */
const standIns = (activity: keyof typeof ACTIVITIES, fields: string[], count: number) =>
  Array.from({ length: count }, (_, at) =>
    exercise(`${ACTIVITIES[activity].name} exercise ${at + 1}`, fields, {
      activityCategory: ACTIVITIES[activity],
      // Two more of the barbell's, the boards' eight.
      ...(activity === "strength" && at < 2 ? barbell : {}),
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
].toSorted(byName);

/** The exercises the boards draw as favourites. */
export const FAVOURITES = [EX.backSquat.id, EX.plank.id, EX.pushUp.id];

/** The user's tags on the library's exercises. */
export const LIBRARY_TAGS = [
  { id: item(471, "").id, name: "Home", exercises: [EX.pushUp.id, EX.plank.id] },
];

const BY_ID = new Map(
  [LIBRARY, LONG, CARDIO_EX, SERIES_EX, GONE_EX]
    .flatMap(Object.values<Exercise>)
    .map((each) => [each.id, each]),
);

/** The exercise with `id` as a routine is read with it. */
export function usedExercise(id: string): StoryExercise | undefined {
  const found = BY_ID.get(id);
  if (!found) return undefined;
  const isRemoved = id === GONE_EX.removed.id;
  const { performanceFields, laterality, loadBasis, distanceScale } = found;
  return {
    id,
    state: isRemoved ? "removed" : found.retiredAt === null ? "current" : "retired",
    version: found.version,
    name: isRemoved ? null : found.name,
    activityCategory: found.activityCategory,
    activityKind: found.activityKind,
    paceBasis: found.paceBasis,
    equipmentRequirement: found.equipmentRequirement,
    muscleGroups: found.muscleGroups,
    meaning: { performanceFields, laterality, loadBasis, distanceScale },
  };
}
