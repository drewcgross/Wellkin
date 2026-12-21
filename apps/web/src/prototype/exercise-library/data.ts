/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241 Exercise Library browse and detail composition). Throwaway: never merged.
// In-memory sample library for the variants to compose. Shapes follow the map's decisions
// (classifications #237, performance fields #238, equipment #239, reference media #240), loosely.

export type Category = "Strength" | "Cardio" | "Mobility" | "Balance" | "Sport" | "Martial arts";
export const CATEGORIES: readonly Category[] = [
  "Strength",
  "Cardio",
  "Mobility",
  "Balance",
  "Sport",
  "Martial arts",
];

export const MUSCLES = [
  "Chest",
  "Shoulders",
  "Triceps",
  "Biceps",
  "Forearms",
  "Lats",
  "Upper back",
  "Lower back",
  "Abdominals",
  "Obliques",
  "Hip flexors",
  "Glutes",
  "Quadriceps",
  "Hamstrings",
  "Adductors",
  "Abductors",
  "Calves",
  "Neck",
  "Traps",
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const EQUIPMENT = [
  "Pull-up bar",
  "Resistance band",
  "Dumbbell",
  "Kettlebell",
  "Barbell",
  "Squat rack",
  "Bench",
  "Elevated surface",
  "Assisted pull-up machine",
  "Bicycle",
  "Swimming pool",
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/** #239: unknown / none / needs (every group required, any item in a group meets it). */
export type Requirement =
  | { kind: "unknown" }
  | { kind: "none" }
  | { kind: "needs"; groups: readonly (readonly Equipment[])[] };

/** #239: the user's available equipment. */
export type Available =
  | { kind: "notSetUp" }
  | { kind: "none" }
  | { kind: "items"; items: readonly Equipment[] };

export type Fit = "fits" | "doesNotFit" | "unknown";

export function fitOf(requirement: Requirement, available: Available): Fit {
  if (requirement.kind === "unknown") return "unknown";
  if (requirement.kind === "none") return "fits";
  const have = available.kind === "items" ? available.items : [];
  return requirement.groups.every((group) => group.some((item) => have.includes(item)))
    ? "fits"
    : "doesNotFit";
}

export function requirementText(requirement: Requirement): string {
  if (requirement.kind === "unknown") return "Equipment not specified";
  if (requirement.kind === "none") return "No equipment";
  return requirement.groups.map((group) => group.join(" or ")).join(" and ");
}

export interface Exercise {
  id: string;
  name: string;
  alternateNames?: readonly string[];
  owner: "system" | "you";
  category: Category;
  family?: string;
  primary: readonly Muscle[];
  secondary: readonly Muscle[];
  requirement: Requirement;
  movement?: "Bilateral" | "Unilateral" | "Alternating";
  fields: readonly string[];
  description: string;
  links?: readonly { label: string; host: string }[];
  images?: number;
  tags?: readonly string[];
}

const none: Requirement = { kind: "none" };
const unknown: Requirement = { kind: "unknown" };
const needs = (...groups: (readonly Equipment[])[]): Requirement => ({ kind: "needs", groups });

export const EXERCISES: readonly Exercise[] = [
  {
    id: "push-up",
    name: "Push-up",
    alternateNames: ["Press-up"],
    owner: "system",
    category: "Strength",
    family: "Push-up",
    primary: ["Chest", "Triceps"],
    secondary: ["Shoulders", "Abdominals"],
    requirement: none,
    movement: "Bilateral",
    fields: ["Repetitions", "Load", "Reps in reserve"],
    description:
      "From a straight-arm plank, lower your chest toward the floor and press back up, keeping your body in one line.",
    links: [{ label: "Push-up technique", host: "youtube.com" }],
  },
  {
    id: "incline-push-up",
    name: "Incline push-up",
    owner: "system",
    category: "Strength",
    family: "Push-up",
    primary: ["Chest", "Triceps"],
    secondary: ["Shoulders"],
    requirement: needs(["Elevated surface", "Bench"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Reps in reserve"],
    description: "A push-up with your hands raised on a bench, box or step.",
  },
  {
    id: "knee-push-up",
    name: "Knee push-up",
    owner: "system",
    category: "Strength",
    family: "Push-up",
    primary: ["Chest", "Triceps"],
    secondary: ["Shoulders"],
    requirement: none,
    movement: "Bilateral",
    fields: ["Repetitions", "Reps in reserve"],
    description: "A push-up from your knees rather than your toes.",
  },
  {
    id: "deficit-push-up",
    name: "Deficit push-up",
    owner: "you",
    category: "Strength",
    family: "Push-up",
    primary: ["Chest"],
    secondary: [],
    requirement: needs(["Elevated surface"]),
    movement: "Bilateral",
    fields: ["Repetitions"],
    description: "Hands on two books so my chest goes lower.",
    tags: ["Home"],
    images: 2,
  },
  {
    id: "pull-up",
    name: "Pull-up",
    alternateNames: ["Chin-up (overhand)"],
    owner: "system",
    category: "Strength",
    family: "Pull-up",
    primary: ["Lats", "Biceps"],
    secondary: ["Upper back", "Forearms"],
    requirement: needs(["Pull-up bar"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Load", "Reps in reserve"],
    description: "Hang from a bar with an overhand grip and pull until your chin clears it.",
  },
  {
    id: "band-assisted-pull-up",
    name: "Band-assisted pull-up",
    owner: "system",
    category: "Strength",
    family: "Pull-up",
    primary: ["Lats", "Biceps"],
    secondary: ["Upper back"],
    requirement: needs(["Pull-up bar"], ["Resistance band"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Assistance", "Reps in reserve"],
    description: "A pull-up with a band looped over the bar under your knee or foot.",
  },
  {
    id: "machine-assisted-pull-up",
    name: "Machine-assisted pull-up",
    owner: "system",
    category: "Strength",
    family: "Pull-up",
    primary: ["Lats", "Biceps"],
    secondary: [],
    requirement: needs(["Assisted pull-up machine"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Assistance", "Setting"],
    description: "A pull-up on a machine whose platform takes part of your weight.",
  },
  {
    id: "goblet-squat",
    name: "Goblet squat",
    owner: "system",
    category: "Strength",
    family: "Squat",
    primary: ["Quadriceps", "Glutes"],
    secondary: ["Adductors", "Abdominals"],
    requirement: needs(["Dumbbell", "Kettlebell"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Load", "Reps in reserve"],
    description: "Hold one weight at your chest and squat between your knees.",
  },
  {
    id: "back-squat",
    name: "Back squat",
    owner: "system",
    category: "Strength",
    family: "Squat",
    primary: ["Quadriceps", "Glutes"],
    secondary: ["Hamstrings", "Lower back"],
    requirement: needs(["Barbell"], ["Squat rack"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Load", "Reps in reserve"],
    description: "Squat with a barbell across your upper back, taken from and returned to a rack.",
  },
  {
    id: "bodyweight-squat",
    name: "Bodyweight squat",
    alternateNames: ["Air squat"],
    owner: "system",
    category: "Strength",
    family: "Squat",
    primary: ["Quadriceps", "Glutes"],
    secondary: [],
    requirement: none,
    movement: "Bilateral",
    fields: ["Repetitions"],
    description: "Squat with no added weight, arms forward for balance.",
  },
  {
    id: "step-up",
    name: "Step-up",
    owner: "system",
    category: "Strength",
    primary: ["Quadriceps", "Glutes"],
    secondary: ["Calves"],
    requirement: needs(["Elevated surface"]),
    movement: "Unilateral",
    fields: ["Repetitions", "Load"],
    description: "Step up onto a stable surface with one leg, then step down.",
  },
  {
    id: "kettlebell-swing",
    name: "Kettlebell swing",
    owner: "system",
    category: "Strength",
    primary: ["Glutes", "Hamstrings"],
    secondary: ["Lower back", "Forearms"],
    requirement: needs(["Kettlebell", "Dumbbell"]),
    movement: "Bilateral",
    fields: ["Repetitions", "Load"],
    description: "Hinge and drive your hips to swing the weight to chest height.",
  },
  {
    id: "plank",
    name: "Plank",
    owner: "system",
    category: "Strength",
    family: "Plank",
    primary: ["Abdominals"],
    secondary: ["Shoulders", "Glutes"],
    requirement: none,
    fields: ["Hold"],
    description: "Hold a straight line from head to heels on your forearms and toes.",
  },
  {
    id: "side-plank",
    name: "Side plank",
    owner: "system",
    category: "Strength",
    family: "Plank",
    primary: ["Obliques"],
    secondary: ["Abductors", "Shoulders"],
    requirement: none,
    movement: "Unilateral",
    fields: ["Hold"],
    description: "Hold your body in a straight line on one forearm and the side of one foot.",
  },
  {
    id: "running",
    name: "Running",
    owner: "system",
    category: "Cardio",
    primary: [],
    secondary: [],
    requirement: none,
    fields: ["Duration", "Distance"],
    description: "Running outdoors or on a treadmill.",
  },
  {
    id: "cycling",
    name: "Cycling",
    owner: "system",
    category: "Cardio",
    primary: [],
    secondary: [],
    requirement: needs(["Bicycle"]),
    fields: ["Duration", "Distance"],
    description: "Riding a bicycle on the road, a trail or a stationary trainer.",
  },
  {
    id: "swimming",
    name: "Swimming",
    owner: "system",
    category: "Cardio",
    primary: [],
    secondary: [],
    requirement: needs(["Swimming pool"]),
    fields: ["Duration", "Distance"],
    description: "Swimming lengths in a pool.",
  },
  {
    id: "hiking",
    name: "Hiking",
    owner: "system",
    category: "Cardio",
    primary: [],
    secondary: [],
    requirement: none,
    fields: ["Duration", "Distance"],
    description: "Walking on trails or hills.",
  },
  {
    id: "hip-flexor-stretch",
    name: "Kneeling hip flexor stretch",
    owner: "system",
    category: "Mobility",
    primary: ["Hip flexors"],
    secondary: [],
    requirement: none,
    movement: "Unilateral",
    fields: ["Hold"],
    description:
      "Kneel on one knee and shift your hips forward until you feel the front of the hip open.",
  },
  {
    id: "single-leg-stand",
    name: "Single-leg stand",
    owner: "system",
    category: "Balance",
    primary: [],
    secondary: [],
    requirement: none,
    movement: "Unilateral",
    fields: ["Hold"],
    description: "Stand on one foot.",
  },
  {
    id: "bjj",
    name: "Brazilian jiu-jitsu",
    alternateNames: ["BJJ"],
    owner: "system",
    category: "Martial arts",
    primary: [],
    secondary: [],
    requirement: unknown,
    fields: ["Duration"],
    description: "A grappling class or open mat.",
  },
  {
    id: "pickleball",
    name: "Pickleball",
    owner: "system",
    category: "Sport",
    primary: [],
    secondary: [],
    requirement: unknown,
    fields: ["Duration"],
    description: "A paddle sport played on a small court.",
  },
  {
    id: "sandbag-carry",
    name: "Sandbag carry",
    owner: "you",
    category: "Strength",
    primary: ["Forearms", "Traps"],
    secondary: [],
    requirement: unknown,
    fields: ["Distance", "Load"],
    description: "",
    tags: ["Garage"],
  },
];

export const FAMILIES = [...new Set(EXERCISES.flatMap(({ family }) => (family ? [family] : [])))];
export const TAGS = [...new Set(EXERCISES.flatMap(({ tags }) => tags ?? []))];

export const exerciseOf = (id: string | undefined) => EXERCISES.find((e) => e.id === id);

export const variationsOf = (exercise: Exercise) =>
  exercise.family === undefined
    ? []
    : EXERCISES.filter((e) => e.family === exercise.family && e.id !== exercise.id);

const folded = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

/** Name and alternate names, every word. */
export const matchesSearch = (exercise: Exercise, search: string) => {
  const words = folded(search).split(/\s+/).filter(Boolean);
  const haystack = folded([exercise.name, ...(exercise.alternateNames ?? [])].join(" "));
  return words.every((word) => haystack.includes(word));
};

/** Admin-maintained grouping for the Your equipment page (prototype guess at the groups). */
export const EQUIPMENT_GROUPS: readonly { name: string; items: readonly Equipment[] }[] = [
  { name: "Bars and racks", items: ["Pull-up bar", "Squat rack", "Assisted pull-up machine"] },
  { name: "Weights", items: ["Dumbbell", "Kettlebell", "Barbell"] },
  { name: "Bands", items: ["Resistance band"] },
  { name: "Benches and surfaces", items: ["Bench", "Elevated surface"] },
  { name: "Cardio and water", items: ["Bicycle", "Swimming pool"] },
];
