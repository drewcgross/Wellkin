/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The library the boards draw: 140 exercises in five groups. Stand-in data.
import type { Exercise, Field } from "./model.ts";

export interface LibraryExercise extends Exercise {
  equipment: string[];
  family: string;
  /** Primary first, then secondary. */
  muscles: { primary: string[]; secondary: string[] };
  favourite?: boolean;
  description?: string;
}

const STRENGTH: readonly Field[] = ["reps", "time", "load", "rir"];
// No RIR: board 03 draws bodyweight members with reps or time only.
const BODYWEIGHT: readonly Field[] = ["reps", "time"];
const HOLD: readonly Field[] = ["time"];
const CARDIO: readonly Field[] = ["distance", "duration", "pace"];

const x = (id: string, name: string, init: Partial<LibraryExercise> = {}): LibraryExercise => ({
  id,
  name,
  category: "strength",
  fields: STRENGTH,
  equipment: ["Barbell"],
  family: "Squat",
  muscles: { primary: ["quadriceps"], secondary: ["glutes"] },
  ...init,
});

export const EX = {
  bench: x("bench", "Barbell bench press", {
    family: "Press",
    muscles: { primary: ["chest"], secondary: ["triceps", "shoulders"] },
  }),
  row: x("row", "Barbell bent-over row", {
    family: "Row",
    muscles: { primary: ["upper-back"], secondary: ["biceps"] },
  }),
  backSquat: x("back-squat", "Barbell back squat", { favourite: true }),
  pushUp: x("push-up", "Push-up", {
    favourite: true,
    fields: BODYWEIGHT,
    equipment: ["Bodyweight"],
    family: "Press",
    muscles: { primary: ["chest"], secondary: ["triceps"] },
  }),
  hipThrust: x("hip-thrust", "Barbell hip thrust", {
    family: "Hinge",
    muscles: { primary: ["glutes"], secondary: ["hamstrings"] },
  }),
  gobletSquat: x("goblet-squat", "Goblet squat", {
    equipment: ["Kettlebell"],
    status: { kind: "updated", change: "equipment is now a kettlebell, not a dumbbell" },
  }),
  uprightRow: x("upright-row", "Barbell upright row", {
    family: "Pull",
    status: { kind: "retired" },
  }),
  plank: x("plank", "Plank", {
    fields: HOLD,
    equipment: ["Bodyweight"],
    family: "Core",
    favourite: true,
  }),
  deadHang: x("dead-hang", "Dead hang", {
    fields: HOLD,
    equipment: ["Pull-up bar"],
    family: "Hang",
  }),
  dbBench: x("db-bench", "Dumbbell bench press", { equipment: ["Dumbbell"], family: "Press" }),
  cableRow: x("cable-row", "Seated cable row", { equipment: ["Cable"], family: "Row" }),
  shoulderPress: x("shoulder-press", "Dumbbell shoulder press", {
    equipment: ["Dumbbell"],
    family: "Press",
  }),
  pullUp: x("pull-up", "Pull-up", {
    fields: BODYWEIGHT,
    equipment: ["Pull-up bar"],
    family: "Pull",
  }),
  squat: x("bw-squat", "Bodyweight squat", { fields: BODYWEIGHT, equipment: ["Bodyweight"] }),
  climber: x("climber", "Mountain climber", {
    fields: BODYWEIGHT,
    equipment: ["Bodyweight"],
    family: "Core",
  }),
  jack: x("jack", "Jumping jack", {
    fields: BODYWEIGHT,
    equipment: ["Bodyweight"],
    family: "Jump",
  }),
  run: x("run", "Run", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: [],
    family: "Run",
  }),
  easyRun: x("easy-run", "Easy run", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: [],
    family: "Run",
  }),
  trackRun: x("track-run", "Track run", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: [],
    family: "Run",
    trackDistance: true,
  }),
  walk: x("walk", "Walk", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: [],
    family: "Walk",
  }),
  hike: x("hike", "Hike", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: [],
    family: "Walk",
  }),
  rowing: x("rowing", "Rowing", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: ["Rowing machine"],
    family: "Row",
    paceBasis: "500m",
  }),
  swim: x("swim", "Freestyle swim", {
    category: "cardio",
    cardio: true,
    fields: CARDIO,
    equipment: [],
    family: "Swim",
    paceBasis: "100m",
  }),
  balance: x("balance", "Single-leg balance", {
    category: "balance",
    fields: HOLD,
    equipment: [],
    family: "Balance",
    eachSide: true,
  }),
  hamstring: x("hamstring", "Hamstring stretch", {
    category: "mobility",
    fields: HOLD,
    equipment: [],
    family: "Stretch",
    eachSide: true,
  }),
  legSwing: x("leg-swing", "Leg swing", {
    category: "mobility",
    fields: ["reps", "rir"],
    equipment: [],
    family: "Swing",
    eachSide: true,
  }),
  longPress: x(
    "long-press",
    "Half-kneeling single-arm dumbbell overhead press with band-resisted external rotation",
    { equipment: ["Dumbbell", "Band"], family: "Press" },
  ),
  longRow: x("long-row", "Chest-supported dumbbell row with a two-second pause", {
    equipment: ["Dumbbell"],
    family: "Row",
  }),
  longSplit: x("long-split", "Dumbbell Bulgarian split squat with the front foot raised", {
    equipment: ["Dumbbell"],
    eachSide: true,
  }),
  backExtension: x("back-extension", "Back extension", {
    fields: BODYWEIGHT,
    family: "Hinge",
    muscles: { primary: ["lower-back"], secondary: ["glutes", "hamstrings"] },
    equipment: ["Back extension bench"],
    description:
      "A hinge face down on a back extension bench with your legs anchored, lifting your upper body from hanging toward the floor to level with your legs.",
  }),
} satisfies Record<string, LibraryExercise>;

/** The sixteen strength exercises shown before "Show 58 more", in the order drawn. */
const SHOWN = [
  EX.backExtension,
  x("band-pull-up", "Band-assisted pull-up", {
    fields: BODYWEIGHT,
    equipment: ["Band"],
    family: "Pull",
  }),
  x("lateral-walk", "Banded lateral walk", {
    fields: BODYWEIGHT,
    equipment: ["Band"],
    family: "Walk",
  }),
  x("pallof", "Banded Pallof press", { fields: BODYWEIGHT, equipment: ["Band"], family: "Core" }),
  EX.backSquat,
  EX.bench,
  EX.row,
  x("curl", "Barbell curl", { family: "Curl" }),
  x("deadlift", "Barbell deadlift", { family: "Hinge" }),
  EX.hipThrust,
  EX.deadHang,
  { ...EX.longSplit, id: "bulgarian", name: "Dumbbell Bulgarian split squat" },
  { ...EX.gobletSquat, status: undefined },
  x("kb-swing", "Kettlebell swing", { equipment: ["Kettlebell"], family: "Hinge" }),
  EX.plank,
  EX.pushUp,
];

const filler = (category: LibraryExercise["category"], count: number, from = 1) =>
  Array.from({ length: count }, (_, i) =>
    x(
      `${category}-${i + from}`,
      `${category[0]!.toUpperCase()}${category.slice(1)} exercise ${i + from}`,
      {
        category,
        fields: category === "cardio" ? CARDIO : category === "strength" ? STRENGTH : HOLD,
        cardio: category === "cardio",
        equipment: [],
      },
    ),
  );

export interface LibraryGroup {
  category: LibraryExercise["category"];
  label: string;
  exercises: LibraryExercise[];
}

export const LIBRARY: LibraryGroup[] = [
  {
    category: "strength",
    label: "Strength",
    // Past the sixteen shown, two more with a barbell make the eight boards 19 and 20 filter to.
    exercises: [
      ...SHOWN,
      x("front-squat", "Barbell front squat"),
      x("overhead-press", "Barbell overhead press", { family: "Press" }),
      ...filler("strength", 56, 3),
    ],
  },
  {
    category: "cardio",
    label: "Cardio",
    exercises: [
      EX.easyRun,
      EX.hike,
      EX.rowing,
      EX.run,
      EX.swim,
      EX.trackRun,
      EX.walk,
      ...filler("cardio", 11),
    ],
  },
  {
    category: "mobility",
    label: "Mobility",
    exercises: [EX.hamstring, EX.legSwing, ...filler("mobility", 24)],
  },
  { category: "balance", label: "Balance", exercises: [EX.balance, ...filler("balance", 8)] },
  { category: "sport", label: "Sport", exercises: filler("sport", 13) },
];

/** How many exercises a group shows before "Show N more". */
export const GROUP_PREVIEW = 16;

export const EQUIPMENT = ["Barbell", "Dumbbell", "Kettlebell", "Band", "Bodyweight"];
