// Public entrypoint (@wellkin/training/seed): dev-only builders for stories and tests, so
// fixtures match what the module really returns. Browser-safe: what writes to the database is in
// @wellkin/training/seed/server.
import type { Capabilities } from "@wellkin/client";
import { PaceBasis } from "@wellkin/core";
import { ActivityKind } from "./src/routine/activity-kind.ts";
import { LOAD_FIELD } from "./src/vocabulary/performance-fields.ts";

export * from "./src/seed/routine-steps.ts";

type Exercise = Capabilities["modules.training.getExercise"]["output"];
type ExerciseSummary = Capabilities["modules.training.listExercises"]["output"]["items"][number];
type Item = { id: string; name: string; retired: boolean };
type Choices = Capabilities["modules.training.getExerciseChoices"]["output"] & {
  equipment: readonly Item[];
};

const item = (id: string, name: string): Item => ({ id, name, retired: false });

/** Activity categories as the baseline ships them, with fixed ids for fixtures. */
export const ACTIVITIES = {
  strength: item("01963d40-0000-7000-8000-000000000001", "Strength"),
  cardio: item("01963d40-0000-7000-8000-000000000002", "Cardio"),
  mobility: item("01963d40-0000-7000-8000-000000000003", "Mobility"),
  balance: item("01963d40-0000-7000-8000-000000000004", "Balance"),
  sport: item("01963d40-0000-7000-8000-000000000005", "Sport"),
  martialArts: item("01963d40-0000-7000-8000-000000000006", "Martial arts"),
} as const;

const KINDS = new Map<string | undefined, ActivityKind>([
  [ACTIVITIES.strength.id, ActivityKind.Strength],
  [ACTIVITIES.cardio.id, ActivityKind.Cardio],
  [ACTIVITIES.mobility.id, ActivityKind.Mobility],
]);

const kindOf = (activity: Exercise["activityCategory"]) =>
  activity && (KINDS.get(activity.id) ?? ActivityKind.Other);

/**
 * An exercise as `getExercise` returns it: a system strength exercise needing no equipment, then
 * `overrides`. Its load counts as a total when it records load.
 */
export const exerciseOf = (
  overrides: Partial<Exercise> & Pick<Exercise, "id" | "name">,
): Exercise => ({
  alternateNames: [],
  origin: "system",
  activityCategory: ACTIVITIES.strength,
  activityKind: kindOf(
    overrides.activityCategory === undefined ? ACTIVITIES.strength : overrides.activityCategory,
  ),
  paceBasis: PaceBasis.KilometerOrMile,
  equipmentRequirement: { kind: "none" },
  description: null,
  instructions: [],
  family: null,
  muscleGroups: { primary: [], secondary: [] },
  performanceFields: ["repetitions"],
  laterality: "bilateral",
  loadBasis: (overrides.performanceFields ?? []).includes(LOAD_FIELD) ? "total" : null,
  distanceScale: null,
  retiredAt: null,
  version: 1,
  createdAt: "2026-02-01T08:00:00.000Z",
  updatedAt: "2026-02-01T08:00:00.000Z",
  images: [],
  ...overrides,
});

/** `exercise` as `listExercises` lists it. */
export const summaryOf = (exercise: Exercise): ExerciseSummary => ({
  id: exercise.id,
  name: exercise.name,
  alternateNames: exercise.alternateNames,
  origin: exercise.origin,
  activityCategory: exercise.activityCategory,
  equipmentRequirement: exercise.equipmentRequirement,
  family: exercise.family,
  muscleGroups: exercise.muscleGroups,
  retiredAt: exercise.retiredAt,
});

const equipment = {
  barbell: item("01963d40-0000-7000-8000-000000000101", "Barbell"),
  rack: item("01963d40-0000-7000-8000-000000000102", "Squat rack"),
  bar: item("01963d40-0000-7000-8000-000000000103", "Pull-up bar"),
  band: item("01963d40-0000-7000-8000-000000000104", "Resistance band"),
  dumbbells: item("01963d40-0000-7000-8000-000000000105", "Dumbbells"),
  kettlebells: item("01963d40-0000-7000-8000-000000000106", "Kettlebells"),
};

/** The equipment the story library's exercises need, by name, as `listEquipment` offers it. */
export const STORY_EQUIPMENT: readonly Item[] = Object.values(equipment).toSorted((a, b) =>
  a.name.localeCompare(b.name),
);

const families = {
  pullUp: item("01963d40-0000-7000-8000-000000000301", "Pull-up"),
  squat: item("01963d40-0000-7000-8000-000000000302", "Squat"),
};

/** The editor's choices in stories: every activity, both families, all the equipment. */
export const STORY_CHOICES: Choices = {
  activityCategories: Object.values(ACTIVITIES),
  families: Object.values(families),
  equipment: STORY_EQUIPMENT,
};

/** A small library for stories, in library order, covering the shapes the library shows. */
export const STORY_LIBRARY: readonly Exercise[] = [
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000201",
    name: "Band-assisted pull-up",
    description: "A pull-up with a resistance band taking part of your weight.",
    instructions: [
      "Loop the band over the bar and put one knee or foot in it.",
      "Hang with straight arms, hands just wider than your shoulders.",
      "Pull until your chin is over the bar, then lower with control.",
    ],
    family: families.pullUp,
    muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
    equipmentRequirement: { kind: "needs", needs: [[equipment.bar], [equipment.band]] },
    performanceFields: ["repetitions", "assistance", "setting"],
  }),
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000202",
    name: "Barbell back squat",
    alternateNames: ["Back squat"],
    description: "A squat with a barbell across the upper back.",
    instructions: [
      "Set the bar on the rack at upper-chest height and step under it.",
      "Sit down and back until your thighs are at least parallel to the floor.",
      "Drive up through your whole foot to standing.",
    ],
    equipmentRequirement: { kind: "needs", needs: [[equipment.barbell], [equipment.rack]] },
    muscleGroups: { primary: ["quadriceps", "glutes"], secondary: ["hamstrings"] },
    performanceFields: ["repetitions", "load", "reps-in-reserve"],
  }),
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000203",
    name: "Dumbbell lunge",
    equipmentRequirement: { kind: "needs", needs: [[equipment.dumbbells, equipment.kettlebells]] },
    muscleGroups: { primary: ["quadriceps"], secondary: ["glutes"] },
    performanceFields: ["repetitions", "load"],
    laterality: "alternating",
    loadBasis: "per_implement",
  }),
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000204",
    name: "Push-up",
    alternateNames: ["Press-up"],
    description: "Lower your chest to the floor and press back up.",
    instructions: ["Start in a plank.", "Lower your chest.", "Press back up."],
    // Secondary is listed out of catalogue order, as stored: the page lists them head to foot.
    muscleGroups: { primary: ["chest"], secondary: ["triceps", "shoulders"] },
    performanceFields: ["repetitions", "reps-in-reserve"],
  }),
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000205",
    name: "Run",
    alternateNames: ["Jog"],
    activityCategory: ACTIVITIES.cardio,
    performanceFields: ["distance", "duration"],
    distanceScale: "long",
  }),
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000206",
    name: "Tennis",
    activityCategory: ACTIVITIES.sport,
    performanceFields: ["duration"],
  }),
  exerciseOf({
    id: "01963d40-0000-7000-8000-000000000207",
    name: "Deficit push-up",
    origin: "private",
    activityCategory: null,
    equipmentRequirement: { kind: "unknown" },
  }),
];
