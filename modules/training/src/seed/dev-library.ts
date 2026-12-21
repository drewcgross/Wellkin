import { uuidV5 } from "@wellkin/core/server";
import type { SeedExercise, SeedVocabularyItem } from "./write-exercises.ts";

// The dev seed's exercise library, until the baseline catalogue's batches ship real system
// exercises. Between them they cover the shapes the library has to show: a loaded strength
// movement, a band-assisted one, a timed hold, a distance activity, a recreational activity, an
// alternate name, an exercise with no description, and alternating, per-implement loading.

const DEV_NAMESPACE = "5a0f0d5e-6f4e-4e8b-9a39-5f5b2b0e7c11";
/** A dev seed item's fixed id, the same in every dev database. */
export const devExerciseId = (key: string) => uuidV5(`dev-seed:${key}`, DEV_NAMESPACE);

const id = devExerciseId;

export const DEV_EQUIPMENT: readonly SeedVocabularyItem[] = [
  { id: id("equipment:barbell"), name: "Barbell" },
  { id: id("equipment:squat-rack"), name: "Squat rack" },
  { id: id("equipment:pull-up-bar"), name: "Pull-up bar" },
  { id: id("equipment:resistance-band"), name: "Resistance band" },
  { id: id("equipment:dumbbells"), name: "Dumbbells" },
  { id: id("equipment:kettlebells"), name: "Kettlebells" },
  { id: id("equipment:tennis-racket"), name: "Tennis racket" },
];

export const DEV_FAMILIES: readonly SeedVocabularyItem[] = [
  { id: id("family:squat"), name: "Squat" },
  { id: id("family:pull-up"), name: "Pull-up" },
  { id: id("family:push-up"), name: "Push-up" },
  { id: id("family:lunge"), name: "Lunge" },
];

const system = { ownerId: null } as const;

export const DEV_EXERCISES: readonly SeedExercise[] = [
  {
    ...system,
    id: id("exercise:barbell-back-squat"),
    name: "Barbell back squat",
    alternateNames: ["Back squat"],
    description: "A squat with a barbell across the upper back.",
    instructions: [
      "Set the bar on the rack at upper-chest height and step under it.",
      "Rest the bar across your upper back, lift it off and step back.",
      "Sit down and back until your thighs are at least parallel to the floor.",
      "Drive up through your whole foot to standing.",
    ],
    activity: "strength",
    familyId: id("family:squat"),
    muscleGroups: { primary: ["quadriceps", "glutes"], secondary: ["hamstrings", "lower-back"] },
    equipment: { kind: "needs", needs: [[id("equipment:barbell")], [id("equipment:squat-rack")]] },
    performanceFields: ["repetitions", "load", "reps-in-reserve"],
  },
  {
    ...system,
    id: id("exercise:band-assisted-pull-up"),
    name: "Band-assisted pull-up",
    description: "A pull-up with a resistance band taking part of your weight.",
    instructions: [
      "Loop the band over the bar and put one knee or foot in it.",
      "Hang with straight arms, hands just wider than your shoulders.",
      "Pull until your chin is over the bar, then lower with control.",
    ],
    activity: "strength",
    familyId: id("family:pull-up"),
    muscleGroups: { primary: ["lats"], secondary: ["biceps", "upper-back"] },
    equipment: {
      kind: "needs",
      needs: [[id("equipment:pull-up-bar")], [id("equipment:resistance-band")]],
    },
    performanceFields: ["repetitions", "assistance", "setting"],
  },
  {
    ...system,
    id: id("exercise:pull-up"),
    name: "Pull-up",
    alternateNames: ["Chin-up"],
    instructions: [
      "Hang from the bar with straight arms.",
      "Pull until your chin is over the bar.",
      "Lower with control.",
    ],
    activity: "strength",
    familyId: id("family:pull-up"),
    muscleGroups: { primary: ["lats"], secondary: ["biceps", "forearms"] },
    equipment: { kind: "needs", needs: [[id("equipment:pull-up-bar")]] },
    performanceFields: ["repetitions", "load", "reps-in-reserve"],
  },
  {
    ...system,
    id: id("exercise:push-up"),
    name: "Push-up",
    alternateNames: ["Press-up"],
    description: "Lower your chest to the floor and press back up.",
    instructions: [
      "Start in a plank with your hands under your shoulders.",
      "Lower your chest to just above the floor, keeping your body straight.",
      "Press back up.",
    ],
    activity: "strength",
    familyId: id("family:push-up"),
    muscleGroups: { primary: ["chest", "triceps"], secondary: ["shoulders", "abdominals"] },
    equipment: { kind: "none" },
    performanceFields: ["repetitions", "reps-in-reserve"],
  },
  {
    ...system,
    id: id("exercise:dumbbell-lunge"),
    name: "Dumbbell lunge",
    description: "A walking lunge holding a weight in each hand.",
    instructions: [
      "Stand holding a weight in each hand at your sides.",
      "Step forward and lower until both knees are bent to about 90 degrees.",
      "Push off the front foot and step through with the other leg.",
    ],
    activity: "strength",
    familyId: id("family:lunge"),
    muscleGroups: { primary: ["quadriceps", "glutes"], secondary: ["hamstrings", "adductors"] },
    equipment: {
      kind: "needs",
      needs: [[id("equipment:dumbbells"), id("equipment:kettlebells")]],
    },
    performanceFields: ["repetitions", "load"],
    laterality: "alternating",
    loadBasis: "per_implement",
  },
  {
    ...system,
    id: id("exercise:plank"),
    name: "Plank",
    description: "Hold your body straight, resting on your forearms and toes.",
    instructions: [
      "Rest on your forearms, elbows under your shoulders.",
      "Lift your hips so your body is straight from head to heels.",
      "Hold, breathing steadily.",
    ],
    activity: "strength",
    muscleGroups: { primary: ["abdominals"], secondary: ["obliques", "shoulders"] },
    equipment: { kind: "none" },
    performanceFields: ["hold"],
  },
  {
    ...system,
    id: id("exercise:run"),
    name: "Run",
    alternateNames: ["Jog"],
    description: "Running at a steady pace.",
    instructions: ["Warm up with a few minutes of walking.", "Run at a pace you can keep."],
    activity: "cardio",
    muscleGroups: { primary: ["quadriceps", "calves"], secondary: ["hamstrings", "glutes"] },
    equipment: { kind: "none" },
    performanceFields: ["distance", "duration"],
    distanceScale: "long",
  },
  {
    ...system,
    id: id("exercise:hip-flexor-stretch"),
    name: "Hip flexor stretch",
    alternateNames: ["Kneeling lunge stretch"],
    description: "A kneeling stretch for the front of the hip.",
    instructions: [
      "Kneel on one knee with the other foot flat in front.",
      "Shift your hips forward until you feel a stretch at the front of the back hip.",
      "Hold, then switch sides.",
    ],
    activity: "mobility",
    muscleGroups: { primary: ["hip-flexors"], secondary: ["quadriceps"] },
    equipment: { kind: "none" },
    performanceFields: ["hold"],
    laterality: "unilateral",
  },
  {
    ...system,
    id: id("exercise:single-leg-stand"),
    name: "Single-leg stand",
    description: "Standing on one foot to train balance.",
    instructions: ["Stand on one foot, the other just off the floor.", "Hold, then switch sides."],
    activity: "balance",
    muscleGroups: { primary: ["calves"], secondary: ["glutes"] },
    equipment: { kind: "none" },
    performanceFields: ["hold"],
    laterality: "unilateral",
  },
  {
    ...system,
    id: id("exercise:tennis"),
    name: "Tennis",
    description: "A game of tennis, singles or doubles.",
    instructions: ["Warm up with a few minutes of easy rallying.", "Play."],
    activity: "sport",
    equipment: { kind: "needs", needs: [[id("equipment:tennis-racket")]] },
    performanceFields: ["duration"],
  },
  {
    ...system,
    id: id("exercise:shadowboxing"),
    name: "Shadowboxing",
    description: "Throwing punches and moving as if against an opponent, without contact.",
    instructions: [
      "Stand in your guard, feet staggered.",
      "Throw combinations and move your feet, keeping your hands up between them.",
    ],
    activity: "martial-arts",
    muscleGroups: { primary: ["shoulders"], secondary: ["calves", "obliques"] },
    equipment: { kind: "none" },
    performanceFields: ["duration"],
  },
];
